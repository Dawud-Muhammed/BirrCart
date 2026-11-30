<?php

namespace App\Growth;

use Illuminate\Support\Facades\DB;

final class History
{
    /** @param array<string, mixed> $changes */
    public static function record(string $subject, int $id, string $action, array $changes = [], ?int $actor = null): void
    {
        DB::table('management_history')->insert([
            'actor_id' => $actor, 'subject' => $subject, 'subject_id' => $id,
            'action' => $action, 'changes' => json_encode($changes, JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);
    }
}
