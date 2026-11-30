<?php

namespace Database\Seeders;

use Illuminate\Database\Query\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

final class CatalogImageSeeder extends Seeder
{
    /**
     * Each supplied catalog preview and thumbnail share the product slug.
     * The original catalogue used the same brand-studio image for every service.
     */
    private const array PRODUCTS = [
        'studio-notebook', 'weekly-planner', 'application-log', 'study-plan',
        'content-calendar', 'stock-worksheet', 'client-brief', 'studio-desk-pack',
        'brand-starter-session', 'poster-design', 'social-media-plan', 'short-video-edit',
        'content-writing', 'website-design-review', 'product-catalogue-layout', 'campaign-planning',
    ];

    public function run(): void
    {
        DB::transaction(function (): void {
            foreach (self::PRODUCTS as $slug) {
                DB::table('products')
                    ->where('slug', $slug)
                    ->where(function (Builder $query): void {
                        $query->whereNull('image')->orWhere('image', '')
                            ->orWhere(fn (Builder $old) => $old->where('kind', 'service')->where('image', '/images/store/brand-studio.webp'));
                    })
                    ->update(['image' => '/images/store/'.$slug.'.webp', 'updated_at' => now()]);
            }
        });
    }
}
