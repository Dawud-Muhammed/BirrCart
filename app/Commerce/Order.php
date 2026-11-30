<?php

namespace App\Commerce;

use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Model;

#[UsePolicy(OrderPolicy::class)]
final class Order extends Model
{
    public function getRouteKeyName(): string
    {
        return 'reference';
    }
}
