<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateAdminCommand extends Command
{
    protected $signature = 'godspeed:create-admin
        {--name= : Nama lengkap admin}
        {--email= : Email admin}
        {--password= : Password admin (minimal 10 karakter)}';

    protected $description = 'Buat atau promosikan akun administrator GodSpeed. secara aman via CLI';

    public function handle(): int
    {
        $name = $this->option('name') ?: env('GODSPEED_ADMIN_NAME') ?: $this->ask('Nama lengkap administrator');
        $email = $this->option('email') ?: env('GODSPEED_ADMIN_EMAIL') ?: $this->ask('Email administrator');
        $password = $this->option('password') ?: env('GODSPEED_ADMIN_PASSWORD') ?: $this->secret('Password administrator (minimal 10 karakter)');

        $validator = Validator::make(
            ['name' => $name, 'email' => $email, 'password' => $password],
            [
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:255'],
                'password' => ['required', 'string', 'min:10'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = User::query()->where('email', $email)->first();

        if ($user) {
            $user->name = $name;
            $user->password = Hash::make($password);
            $user->role = 'admin';
            $user->status = 'active';
            $user->email_verified_at ??= now();
            $user->save();

            $this->info("Akun admin diperbarui untuk {$user->email}.");

            return self::SUCCESS;
        }

        $user = new User;
        $user->name = $name;
        $user->email = $email;
        $user->password = Hash::make($password);
        $user->role = 'admin';
        $user->status = 'active';
        $user->email_verified_at = now();
        $user->save();

        $this->info("Akun admin baru dibuat untuk {$user->email}.");

        return self::SUCCESS;
    }
}
