<?php

namespace Database\Seeders;

use Illuminate\Database\Query\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

final class CatalogImageSeeder extends Seeder
{
    private const array DOCUMENTS = [
        'weekly-planner', 'application-log', 'study-plan', 'content-calendar', 'stock-worksheet', 'client-brief',
    ];

    public static function documentPreview(string $slug): string
    {
        return '/images/catalog/'.$slug.'.webp';
    }

    public function run(): void
    {
        $retired = $this->retiredPaths();

        DB::transaction(function () use ($retired): void {
            foreach (self::DOCUMENTS as $slug) {
                DB::table('products')->where('slug', $slug)->where('kind', 'digital')
                    ->where(fn (Builder $q) => $q->whereNull('image')->orWhere('image', '')->orWhereIn('image', $retired))
                    ->whereExists(fn (Builder $files) => $files->selectRaw('1')->from('digital_files')
                        ->whereColumn('product_id', 'products.id')->where('active', true)->where('path', 'catalog/demo/'.$slug.'.pdf'))
                    ->update(['image' => self::documentPreview($slug), 'updated_at' => now()]);
            }

            // Exact old asset URLs can also be attached to renamed or merchant-created products.
            DB::table('products')->whereIn('image', $retired)->update(['image' => null, 'updated_at' => now()]);
        });
    }

    /** @return list<string> */
    private function retiredPaths(): array
    {
        $paths = ['/images/store/studio-desk-pack-small.webp'];
        $oldCovers = [...self::DOCUMENTS, 'studio-notebook', 'studio-desk-pack', 'brand-studio', 'brand-starter-session',
            'poster-design', 'social-media-plan', 'short-video-edit', 'content-writing', 'website-design-review',
            'product-catalogue-layout', 'campaign-planning'];

        foreach ($oldCovers as $slug) {
            $paths[] = '/images/store/'.$slug.'.webp';
            $paths[] = '/images/store/'.$slug.'-thumb.webp';
        }
        foreach (['studio-pack-hero-480', 'studio-pack-hero-850', 'studio-pack-hero-1380', 'studio-pack-mobile-480', 'studio-pack-mobile-850',
            'cinema/studio-notes-720', 'cinema/studio-notes-1440', 'cinema/studio-notes-phone-480', 'cinema/studio-notes-phone-800'] as $base) {
            $paths[] = '/images/store/'.$base.'.avif';
            $paths[] = '/images/store/'.$base.'.webp';
        }
        $paths[] = '/images/store/cinema/studio-notes-film.mp4';
        $paths[] = '/images/store/cinema/studio-notes-film-phone.mp4';

        return $paths;
    }
}
