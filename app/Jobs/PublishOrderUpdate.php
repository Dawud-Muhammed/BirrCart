<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;

final class PublishOrderUpdate implements ShouldQueue
{
    use Queueable;

    public int $tries = 4;

    public int $timeout = 15;

    /** @var list<int> */
    public array $backoff = [10, 60, 180];

    public function __construct(public readonly int $eventId) {}

    public function handle(): void
    {
        // A worker revalidates visibility; the event primary key makes replay idempotent.
        $public = DB::table('order_events as e')->join('orders as o', 'o.id', '=', 'e.order_id')
            ->where('e.id', $this->eventId)->where('e.public', true)->whereNotNull('o.user_id')->exists();
        if ($public) {
            DB::table('order_updates')->insertOrIgnore(['event_id' => $this->eventId, 'published_at' => now()]);
        }
    }
}
