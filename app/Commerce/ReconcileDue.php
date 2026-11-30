<?php

namespace App\Commerce;

use App\Jobs\ReconcilePayment;
use Illuminate\Support\Facades\DB;

class ReconcileDue
{
    public function __invoke(): void
    {
        DB::table('payment_attempts')->where('status', 'pending')->where('method', 'chapa')
            ->when(! app()->environment('testing'), fn ($query) => $query->where('mode', 'live'))
            ->where(fn ($q) => $q->whereNull('last_checked_at')->orWhere('last_checked_at', '<', now()->subMinutes(4)))
            ->orderByRaw('last_checked_at ASC NULLS FIRST')->orderBy('id')->limit(250)
            ->pluck('id')->each(fn ($id) => ReconcilePayment::dispatch($id)->afterCommit());
    }
}
