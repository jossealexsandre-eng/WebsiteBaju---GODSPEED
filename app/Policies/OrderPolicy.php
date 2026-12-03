<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function view(User $user, Order $order): bool
    {
        return $user->isAdmin() || (int) $order->user_id === (int) $user->id;
    }

    public function pay(User $user, Order $order): bool
    {
        return (int) $order->user_id === (int) $user->id;
    }

    public function manage(User $user): bool
    {
        return $user->isAdmin();
    }
}
