<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Product> */
final class ProductFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'slug' => 'draft-'.Str::lower((string) Str::ulid()),
            'name' => 'Untitled item',
            'name_am' => '',
            'kind' => 'physical',
            'category' => 'Stationery',
            'description' => '',
            'description_am' => '',
            'price_minor' => 0,
            'stock' => 0,
            'active' => false,
            'image' => null,
            'details' => [],
        ];
    }
}
