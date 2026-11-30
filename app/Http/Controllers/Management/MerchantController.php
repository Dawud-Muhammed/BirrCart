<?php

namespace App\Http\Controllers\Management;

use App\Growth\History;
use App\Growth\MerchantCatalog;
use App\Growth\Programs;
use App\Growth\Reports;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

final class MerchantController
{
    public const TITLES = [
        'reports' => 'Sales reports', 'products' => 'Catalog & stock', 'bundles' => 'Bundle contents',
        'promotions' => 'Scheduled deals', 'files' => 'Digital files', 'zones' => 'Delivery areas',
        'homepage' => 'Homepage content', 'affiliates' => 'Affiliate applications', 'commissions' => 'Commission ledger',
        'prizes' => 'Reward prizes', 'redemptions' => 'Reward redemptions', 'settings' => 'Program settings',
        'staff' => 'Delivery staff', 'history' => 'Activity history', 'jobs' => 'Failed jobs',
    ];

    public function index(Reports $reports): Response
    {
        return Inertia::render('manage/owner', ['section' => 'overview', 'sections' => self::TITLES, 'reports' => $reports->snapshot()]);
    }

    public function section(string $section, Request $request, Reports $reports): Response
    {
        abort_unless(isset(self::TITLES[$section]), 404);
        $input = $request->validate(['q' => 'nullable|string|max:120', 'status' => 'nullable|string|max:30', 'page' => 'nullable|integer|min:1|max:100000']);
        $props = ['section' => $section, 'sections' => self::TITLES, 'query' => $input['q'] ?? '', 'status' => $input['status'] ?? ''];
        if ($section === 'reports') {
            $props['reports'] = $reports->snapshot();
        } elseif ($section === 'settings') {
            $settings = DB::table('program_settings')->select('*')->selectRaw('xmin::text as version')->where('id', 1)->firstOrFail();
            $settings->eligible_kinds = json_decode($settings->eligible_kinds, true);
            $props['settings'] = $settings;
            $props['prizeWeight'] = (int) DB::table('prizes')->where('active', true)->sum('weight');
        } else {
            [$query,$fields] = $this->records($section);
            if (in_array($section, ['products', 'promotions', 'prizes', 'zones', 'homepage'], true)) {
                if ($section === 'promotions') {
                    $query->selectRaw('t.xmin::text as version');
                } else {
                    $query->select('*')->selectRaw('xmin::text as version');
                }
            }
            $search = $props['query'];
            if ($search !== '') {
                $query->where(function (Builder $filter) use ($search, $fields) {
                    foreach ($fields as $field) {
                        $filter->orWhereLike($field, '%'.$search.'%');
                    }
                });
            }
            if ($props['status'] !== '') {
                $state = $props['status'];
                match ($section) {
                    'affiliates' => $query->where('a.status', $state),
                    'commissions' => $query->where('c.status', $state),
                    'redemptions' => $state === 'used' ? $query->whereNotNull('s.redeemed_at') : $query->whereNull('s.redeemed_at'),
                    'products','zones','homepage','prizes' => $query->where('active', $state === 'active'),
                    'promotions','files' => $query->where('t.active', $state === 'active'),
                    default => null,
                };
            }
            $props['records'] = $query->paginate(20)->withQueryString();
            if (in_array($section, ['bundles', 'promotions', 'files', 'homepage', 'prizes'], true)) {
                $options = DB::table('products')->orderBy('name')->select('id', 'name', 'kind');
                $props['options'] = ($section === 'files' ? $options->where('kind', 'digital') : $options)->get();
            }
        }

        return Inertia::render('manage/owner', $props);
    }

    /** @return array{Builder, list<string>} */
    private function records(string $section): array
    {
        return match ($section) {
            'products' => [DB::table('products')->orderByDesc('id'), ['name', 'name_am', 'category', 'slug']],
            'zones' => [DB::table('delivery_zones')->orderBy('name'), ['name', 'name_am']],
            'homepage' => [DB::table('homepage_sections')->orderBy('position')->orderBy('id'), ['title', 'title_am', 'slot']],
            'prizes' => [DB::table('prizes')->orderBy('id'), ['name', 'name_am', 'kind']],
            'promotions','files' => [
                DB::table(($section === 'files' ? 'digital_files' : 'promotions').' as t')->join('products as p', 'p.id', '=', 't.product_id')
                    ->select($section === 'files' ? ['t.id', 't.product_id', 't.name', 't.active', 't.updated_at'] : ['t.*'])
                    ->addSelect('p.name as product')->orderByDesc('t.id'), ['t.name', 'p.name'],
            ],
            'bundles' => [DB::table('bundle_items as b')->join('products as p', 'p.id', '=', 'b.product_id')->join('products as pack', 'pack.id', '=', 'b.bundle_id')
                ->select('b.*', 'p.name as product', 'pack.name as bundle')->orderBy('pack.name')->orderBy('p.name'), ['p.name', 'pack.name']],
            'staff' => [DB::table('users')->where('role', 'delivery')->select('id', 'name', 'email')->orderBy('name'), ['name', 'email']],
            'affiliates' => [DB::table('affiliates as a')->join('users as u', 'u.id', '=', 'a.user_id')->select('a.id', 'u.name', 'a.code', 'a.status', 'a.created_at')->orderByDesc('a.id'), ['u.name', 'a.code']],
            'commissions' => [DB::table('commissions as c')->join('referrals as r', 'r.id', '=', 'c.referral_id')->join('affiliates as a', 'a.id', '=', 'r.affiliate_id')
                ->leftJoin('commission_adjustments as adjust', 'adjust.commission_id', '=', 'c.id')
                ->select('c.*', 'a.code as affiliate', 'adjust.amount_minor as adjustment_minor', 'adjust.reason')->orderByDesc('c.id'), ['a.code', 'c.payout_reference']],
            'redemptions' => [DB::table('spins as s')->leftJoin('orders as o', 'o.id', '=', 's.order_id')
                ->select('s.id', 's.label', 's.expires_at', 's.redeemed_at', 's.created_at', 'o.reference as order')->orderByDesc('s.id'), ['s.label', 'o.reference']],
            'history' => [DB::table('management_history as h')->leftJoin('users as u', 'u.id', '=', 'h.actor_id')->select('h.*', 'u.name as actor')->orderByDesc('h.id'), ['h.subject', 'h.action', 'u.name']],
            'jobs' => [DB::table('failed_jobs')->select('id', 'uuid', 'queue', 'failed_at')->orderByDesc('id'), ['uuid', 'queue']],
            default => abort(404),
        };
    }

    public function save(string $section, Request $request, Programs $programs, MerchantCatalog $catalog): RedirectResponse
    {
        abort_unless($request->user() && $request->user()->role === 'owner', 403);
        $actor = (int) $request->user()->id;
        if (in_array($section, MerchantCatalog::SECTIONS, true)) {
            $catalog->save($section, $request, $actor);
        } elseif ($section === 'commissions') {
            $data = $request->validate(['id' => 'required|integer|exists:commissions,id', 'decision' => ['required', Rule::in(['approved', 'paid', 'rejected'])],
                'reference' => ['required_if:decision,paid', 'nullable', 'string', 'max:120', Rule::unique('commissions', 'payout_reference')->ignore($request->integer('id'))]]);
            $programs->decideCommission((int) $data['id'], $data['decision'], $data['reference'] ?? null, $actor);
        } elseif ($section === 'affiliates') {
            $data = $request->validate(['id' => 'required|integer|exists:affiliates,id', 'decision' => ['required', Rule::in(['approved', 'rejected', 'suspended'])]]);
            DB::transaction(function () use ($data, $actor) {
                $affiliate = DB::table('affiliates')->where('id', $data['id'])->lockForUpdate()->firstOrFail();
                DB::table('affiliates')->where('id', $affiliate->id)->update(['status' => $data['decision'], 'updated_at' => now()]);
                History::record('affiliates', $affiliate->id, $data['decision'], ['previous_status' => $affiliate->status], $actor);
            });
        } elseif ($section === 'settings') {
            $this->settings($request, $actor);
        } elseif ($section === 'staff') {
            $this->staff($request, $actor);
        } elseif ($section === 'jobs') {
            $data = $request->validate(['uuid' => 'required|uuid|exists:failed_jobs,uuid']);
            $row = DB::table('failed_jobs')->where('uuid', $data['uuid'])->firstOrFail();
            Artisan::call('queue:retry', ['id' => [$row->uuid]]);
            History::record('failed_jobs', $row->id, 'retried', [], $actor);
        } else {
            abort(404);
        }

        return back(303)->with('merchant_saved', true);
    }

    private function settings(Request $request, int $actor): void
    {
        $data = $request->validate([
            'affiliate_enabled' => 'required|boolean', 'referral_days' => 'required|integer|min:1|max:366',
            'commission_bps' => 'required|integer|min:0|max:10000', 'payout_days' => 'required|integer|min:0|max:366',
            'eligible_kinds' => 'required|array|min:1', 'eligible_kinds.*' => ['distinct', Rule::in(['physical', 'digital', 'service', 'bundle'])],
            'spin_enabled' => 'required|boolean', 'rules_approved' => 'required|boolean', 'rewards_approved' => 'required|boolean',
            'verified_only' => 'required|boolean', 'minimum_account_days' => 'required|integer|min:0|max:366',
            'daily_limit' => 'required|integer|min:1|max:20', 'lifetime_limit' => 'required|integer|gte:daily_limit|max:1000',
            'whatsapp_url' => ['nullable', 'string', 'max:250', 'regex:~^https://wa\.me/[0-9]{6,18}$~'],
            'telegram_url' => ['nullable', 'string', 'max:250', 'regex:~^https://t\.me/[A-Za-z0-9_]{5,32}$~'],
        ]);
        DB::transaction(function () use ($request, $data, $actor) {
            $current = DB::table('program_settings')->select('*')->selectRaw('xmin::text as version')->where('id', 1)->lockForUpdate()->firstOrFail();
            if ($request->input('version') !== $current->version) {
                throw ValidationException::withMessages(['version' => __('Settings or prizes changed. Refresh and review before saving.')]);
            }
            if ($request->boolean('spin_enabled') && (! $request->boolean('rules_approved') || ! $request->boolean('rewards_approved')
                || (int) DB::table('prizes')->where('active', true)->sum('weight') !== 10000)) {
                throw ValidationException::withMessages(['spin_enabled' => __('Record both approvals and configure active prizes totaling 10,000 basis points.')]);
            }
            $data['eligible_kinds'] = json_encode($data['eligible_kinds'], JSON_THROW_ON_ERROR);
            $data['rules_approved_at'] = $request->boolean('rules_approved') ? ($current->rules_approved_at ?? now()) : null;
            $data['rewards_approved_at'] = $request->boolean('rewards_approved') ? ($current->rewards_approved_at ?? now()) : null;
            $data['approved_by'] = $data['rules_approved_at'] || $data['rewards_approved_at'] ? $actor : null;
            unset($data['rules_approved'], $data['rewards_approved']);
            DB::table('program_settings')->where('id', 1)->update($data);
            History::record('program_settings', 1, 'configured', $data, $actor);
        }, 3);
    }

    private function staff(Request $request, int $actor): void
    {
        $data = $request->validate(['email' => 'required|email|max:255', 'decision' => ['required', Rule::in(['grant', 'revoke'])]]);
        DB::transaction(function () use ($data, $actor) {
            $user = DB::table('users')->whereNull('deleted_at')->whereRaw('lower(email) = lower(?)', [$data['email']])->lockForUpdate()->first();
            if (! $user || $user->role === 'owner' || $user->id === $actor || ($data['decision'] === 'grant' && ! $user->email_verified_at)) {
                throw ValidationException::withMessages(['email' => __('Use an existing customer or courier with a verified email address.')]);
            }
            $role = $data['decision'] === 'grant' ? 'delivery' : 'customer';
            if ($role === 'customer') {
                $assignments = DB::table('shipments')->where('staff_id', $user->id)->whereNotIn('status', ['delivered', 'cancelled']);
                $orders = (clone $assignments)->lockForUpdate()->pluck('order_id');
                $assignments->update(['staff_id' => null, 'status' => 'pending', 'updated_at' => now()]);
                foreach ($orders as $orderId) {
                    DB::table('order_events')->insert(['order_id' => $orderId, 'actor_id' => $actor, 'event' => 'assignment_revoked',
                        'public' => false, 'note' => 'Delivery access revoked for staff '.$user->id, 'created_at' => now()]);
                }
            }
            DB::table('users')->where('id', $user->id)->update(['role' => $role, 'updated_at' => now()]);
            History::record('staff', $user->id, $data['decision'], ['role' => $role], $actor);
        }, 3);
    }
}
