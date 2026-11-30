<?php

namespace App\Growth;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

final class MerchantCatalog
{
    public const SECTIONS = ['products', 'bundles', 'promotions', 'files', 'zones', 'homepage', 'prizes'];

    public const DETAILS = ['format', 'benefits', 'deliverables', 'turnaround', 'revisions', 'requirements'];

    public function save(string $section, Request $request, int $actor): void
    {
        if ($section === 'files') {
            $this->file($request, $actor);

            return;
        }
        DB::transaction(function () use ($section, $request, $actor) {
            if ($section === 'bundles') {
                $this->bundle($request, $actor);

                return;
            }
            $id = $request->integer('id');
            $resource = match ($section) {
                'products' => 'products', 'promotions' => 'promotions', 'zones' => 'delivery_zones',
                'homepage' => 'homepage_sections', 'prizes' => 'prizes', default => abort(404),
            };
            if ($section === 'prizes') {
                DB::table('program_settings')->where('id', 1)->lockForUpdate()->firstOrFail();
            }
            $row = $id ? DB::table($resource)->select('*')->selectRaw('xmin::text as version')->where('id', $id)->lockForUpdate()->firstOrFail() : null;
            if ($row && $request->input('version') !== $row->version) {
                throw ValidationException::withMessages(['version' => __('Someone updated this record. Refresh before editing.')]);
            }
            $rules = match ($section) {
                'products' => [
                    'name' => 'required|string|max:200', 'name_am' => 'required|string|max:200', 'slug' => ['required', 'alpha_dash:ascii', 'max:130', Rule::unique('products')->ignore($id)],
                    'kind' => ['required', Rule::in(['physical', 'digital', 'service', 'bundle'])], 'category' => 'required|string|max:100',
                    'description' => 'nullable|string|max:10000', 'description_am' => 'nullable|string|max:10000',
                    'price_minor' => 'required|integer|min:1|max:1000000000', 'stock' => 'required|integer|min:0|max:1000000',
                    'image' => ['nullable', 'string', 'max:255', 'regex:~^(?:/images/[a-zA-Z0-9/_.-]+|https://[^\s]+)$~'],
                ],
                'zones' => ['name' => ['required', 'string', 'max:150', Rule::unique('delivery_zones')->ignore($id)], 'name_am' => 'required|string|max:150', 'fee_minor' => 'required|integer|min:0|max:10000000'],
                'promotions' => ['name' => 'required|string|max:180', 'product_id' => 'required|integer|exists:products,id', 'price_minor' => 'required|integer|min:1|max:1000000000',
                    'starts_at' => 'required|date', 'ends_at' => 'required|date|after:starts_at'],
                'homepage' => ['slot' => ['required', Rule::in(['banner', 'weekly_pack', 'featured', 'recommended', 'review'])], 'product_id' => 'nullable|integer|exists:products,id',
                    'title' => 'required|string|max:200', 'title_am' => 'required|string|max:200', 'body' => 'required_if:slot,review|nullable|string|max:4500', 'body_am' => 'required_if:slot,review|nullable|string|max:4500',
                    'position' => 'required|integer|min:0|max:999', 'starts_at' => 'nullable|date', 'ends_at' => ['nullable', 'date', Rule::when($request->filled('starts_at'), 'after:starts_at')]],
                'prizes' => ['name' => 'required|string|max:180', 'name_am' => 'required|string|max:180', 'kind' => ['required', Rule::in(['discount', 'product_offer', 'none'])],
                    'weight' => 'required|integer|min:1|max:10000', 'value_minor' => [Rule::requiredIf($request->input('kind') !== 'none'), 'nullable', 'integer', 'min:1', 'max:100000000'],
                    'valid_days' => 'required|integer|min:1|max:366', 'product_id' => 'required_if:kind,product_offer|nullable|integer|exists:products,id'],
            };
            $data = $request->validate($rules + ['active' => 'required|boolean']);
            foreach (['starts_at', 'ends_at'] as $date) {
                if (isset($data[$date])) {
                    $data[$date] = CarbonImmutable::parse($data[$date], 'Africa/Addis_Ababa')->utc();
                }
            }
            if ($section === 'products') {
                if ($row && $row->kind !== $data['kind']) {
                    throw ValidationException::withMessages(['kind' => __('Create a new item to change its product type.')]);
                }
                $details = [];
                foreach (self::DETAILS as $key) {
                    foreach ([$key, $key.'_am'] as $field) {
                        $details[$field] = $request->validate([$field => 'nullable|string|max:4000'])[$field] ?? '';
                    }
                }
                $data['details'] = json_encode($details, JSON_THROW_ON_ERROR);
                foreach (['description', 'description_am'] as $key) {
                    $data[$key] ??= '';
                }
            }
            if ($section === 'prizes') {
                $data['product_id'] = $data['kind'] === 'product_offer' ? $data['product_id'] : null;
                $data['value_minor'] = $data['kind'] === 'none' ? 0 : $data['value_minor'];
                DB::table('program_settings')->where('id', 1)->update(['spin_enabled' => false, 'rewards_approved_at' => null]);
            }
            if ($section === 'promotions') {
                $product = DB::table('products')->where('id', $data['product_id'])->lockForUpdate()->firstOrFail();
                if ($data['price_minor'] >= $product->price_minor) {
                    throw ValidationException::withMessages(['price_minor' => __('The deal price must be below the regular price.')]);
                }
                if ($data['active'] && DB::table('promotions')->where('product_id', $product->id)->where('active', true)
                    ->where('id', '!=', $id)->where('starts_at', '<', $data['ends_at'])->where('ends_at', '>', $data['starts_at'])->exists()) {
                    throw ValidationException::withMessages(['starts_at' => __('The dates overlap another active deal for this item.')]);
                }
            }
            if ($section === 'homepage' && $data['slot'] === 'weekly_pack' && ! DB::table('products')->where('id', $data['product_id'] ?? null)->where('kind', 'bundle')->exists()) {
                throw ValidationException::withMessages(['product_id' => __('Select a bundle for the weekly pack.')]);
            }
            $data['updated_at'] = now();
            if ($row) {
                DB::table($resource)->where('id', $id)->update($data);
            } else {
                $id = DB::table($resource)->insertGetId($data + ['created_at' => now()]);
            }
            History::record($resource, $id, $row ? 'updated' : 'created', $data, $actor);
        }, 3);
    }

    private function bundle(Request $request, int $actor): void
    {
        $data = $request->validate(['bundle_id' => 'required|integer|exists:products,id', 'product_id' => 'required|integer|exists:products,id|different:bundle_id',
            'quantity' => 'required|integer|min:0|max:999']);
        $bundle = DB::table('products')->where('id', $data['bundle_id'])->lockForUpdate()->firstOrFail();
        $product = DB::table('products')->where('id', $data['product_id'])->firstOrFail();
        if ($bundle->kind !== 'bundle' || $product->kind === 'bundle') {
            throw ValidationException::withMessages(['product_id' => __('Choose an individual item for this bundle.')]);
        }
        $key = ['bundle_id' => $bundle->id, 'product_id' => $product->id];
        if ((int) $data['quantity'] === 0) {
            DB::table('bundle_items')->where($key)->delete();
        } else {
            DB::table('bundle_items')->updateOrInsert($key, ['quantity' => $data['quantity']]);
        }
        History::record('bundle_items', $bundle->id, 'quantity', $data, $actor);
    }

    private function file(Request $request, int $actor): void
    {
        $data = $request->validate(['product_id' => ['required', 'integer', Rule::exists('products', 'id')->where('kind', 'digital')],
            'file' => 'required|file|mimes:pdf,zip,txt,csv,png,jpg,webp|max:4096',
            'replace_id' => ['nullable', 'integer', Rule::exists('digital_files', 'id')->where('product_id', $request->integer('product_id'))],
            'name' => ['required', 'string', 'max:180', 'regex:~^[^/\\\\\p{C}]+$~u']]);
        $disk = config('filesystems.default');
        abort_unless(in_array($disk, ['local', 's3'], true), 503);
        $upload = $request->file('file');
        $path = $upload->store('products/'.$data['product_id'], ['disk' => $disk, 'visibility' => 'private']);
        if ($path === false) {
            throw ValidationException::withMessages(['file' => __('Upload failed. Retry with your original file.')]);
        }
        try {
            DB::transaction(function () use ($data, $path, $disk, $actor) {
                $product = DB::table('products')->where('id', $data['product_id'])->lockForUpdate()->firstOrFail();
                if (! empty($data['replace_id'])) {
                    $active = DB::table('digital_files')->where('id', $data['replace_id'])->where('product_id', $product->id)->where('active', true);
                    $previous = (clone $active)->lockForUpdate()->first();
                    if (! $previous) {
                        throw ValidationException::withMessages(['replace_id' => __('This version was already replaced. Refresh the file list.')]);
                    }
                    $active->update(['active' => false, 'updated_at' => now()]);
                    if (preg_match('~^catalog/demo/([a-z0-9-]+)\.pdf$~D', $previous->path, $match)
                        && $product->image === '/images/catalog/'.$match[1].'.webp'
                        && ! DB::table('digital_files')->where('product_id', $product->id)->where('path', $previous->path)->where('active', true)->exists()) {
                        DB::table('products')->where('id', $product->id)->update(['image' => null, 'updated_at' => now()]);
                    }
                }
                $id = DB::table('digital_files')->insertGetId(['product_id' => $data['product_id'], 'disk' => $disk, 'path' => $path, 'name' => $data['name'],
                    'active' => true, 'created_at' => now(), 'updated_at' => now()]);
                History::record('digital_files', $id, 'uploaded', ['name' => $data['name'], 'replaces' => $data['replace_id'] ?? null], $actor);
            }, 3);
        } catch (Throwable $error) {
            Storage::disk($disk)->delete($path);
            throw $error;
        }
    }
}
