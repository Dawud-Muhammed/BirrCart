<?php

namespace App\Commerce;

use App\Models\User;

final class OrderPolicy
{
    public function view(?User $user, Order $order): bool
    {
        if ($order->user_id !== null) {
            return $user !== null && (int) $user->id === (int) $order->user_id;
        }

        return in_array($order->reference, session('guest_orders', []), true);
    }
}
