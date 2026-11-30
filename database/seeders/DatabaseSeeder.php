<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing', 'staging')) {
            throw new \RuntimeException('Demo inventory requires a local, testing or staging environment.');
        }
        $this->call([StoreDemoSeeder::class, CatalogImageSeeder::class, ProgramDemoSeeder::class]);
    }
}
