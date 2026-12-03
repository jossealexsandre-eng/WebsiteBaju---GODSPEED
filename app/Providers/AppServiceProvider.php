<?php

namespace App\Providers;

use App\Models\Address;
use App\Models\Order;
use App\Policies\AddressPolicy;
use App\Policies\OrderPolicy;
use App\Services\Payment\DokuCheckoutService;
use App\Services\Payment\PaymentGatewayInterface;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PaymentGatewayInterface::class, DokuCheckoutService::class);
    }

    public function boot(): void
    {
        if (app()->environment('production') || (bool) getenv('VERCEL') || request()->header('X-Forwarded-Proto') === 'https') {
            URL::forceScheme('https');
        }

        Gate::policy(Order::class, OrderPolicy::class);
        Gate::policy(Address::class, AddressPolicy::class);
    }
}
