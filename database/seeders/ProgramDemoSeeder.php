<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

final class ProgramDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing', 'staging'])) {
            return;
        }
        DB::table('program_settings')->where('id', 1)->update(['affiliate_enabled' => true, 'commission_bps' => 500, 'payout_days' => 7]);
        if (! DB::table('prizes')->exists()) {
            DB::table('prizes')->insert([
                ['name' => 'ETB 50 store reward', 'name_am' => 'የ50 ብር ቅናሽ', 'kind' => 'discount', 'weight' => 2500, 'value_minor' => 5000, 'valid_days' => 7, 'active' => true, 'created_at' => now(), 'updated_at' => now()],
                ['name' => 'Try again next time', 'name_am' => 'በሚቀጥለው እንደገና ይሞክሩ', 'kind' => 'none', 'weight' => 7500, 'value_minor' => 0, 'valid_days' => 1, 'active' => true, 'created_at' => now(), 'updated_at' => now()],
            ]);
        }
    }
}
