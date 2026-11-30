<?php

namespace App\Models;

use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['slug', 'kind', 'category', 'name', 'name_am', 'description', 'description_am', 'price_minor', 'stock', 'active', 'image', 'details'])]
final class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['price_minor' => 'integer', 'stock' => 'integer', 'active' => 'boolean', 'details' => 'array'];
    }
}
