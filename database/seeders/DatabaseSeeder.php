<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        \App\Models\User::updateOrCreate(
            ['email' => 'admin@godspeed.test'],
            [
                'name' => 'GodSpeed Admin',
                'password' => \Illuminate\Support\Facades\Hash::make('Password123!'),
                'role' => 'admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );

        \App\Models\User::updateOrCreate(
            ['email' => 'customer@godspeed.test'],
            [
                'name' => 'Demo Customer',
                'password' => \Illuminate\Support\Facades\Hash::make('Password123!'),
                'role' => 'customer',
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );

        $this->call([
            GodSpeedDemoSeeder::class,
        ]);
    }
}
