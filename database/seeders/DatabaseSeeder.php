<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin accounts are never hardcoded in version control.
        // Provision admin users securely via `php artisan godspeed:create-admin`.
        $this->call([
            GodSpeedDemoSeeder::class,
        ]);
    }
}
