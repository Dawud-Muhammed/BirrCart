<?php

use App\Models\Product;
use App\Models\User;
use Database\Seeders\CatalogImageSeeder;
use Database\Seeders\StoreDemoSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    Storage::fake('local');
    $this->seed(StoreDemoSeeder::class);
});

it('builds the four catalog kinds through the product factory with public excerpts for the six printables', function (): void {
    expect(Product::query()->count())->toBe(16)
        ->and(Product::query()->where('kind', '!=', 'digital')->whereNotNull('image')->count())->toBe(0)
        ->and(Product::query()->distinct()->pluck('kind')->sort()->values()->all())->toBe(['bundle', 'digital', 'physical', 'service']);

    $documents = Product::query()->where('kind', 'digital')->get();
    expect($documents)->toHaveCount(6);
    foreach ($documents as $document) {
        $preview = '/images/catalog/'.$document->slug;
        expect($document->image)->toBe($preview.'.webp')
            ->and(getimagesize(public_path($preview.'.webp'))[0])->toBe(960)
            ->and(getimagesize(public_path($preview.'-thumb.webp'))[0])->toBe(360);
    }
    expect(Product::factory()->count(2)->create()->pluck('slug')->unique())->toHaveCount(2)
        ->and(Product::query()->where('active', true)->count())->toBe(16);
});

it('replaces only the retired seed artwork and leaves merchant fields and private files intact on repeat runs', function (): void {
    $weekly = Product::query()->where('slug', 'weekly-planner')->firstOrFail();
    $weekly->update(['image' => '/images/store/weekly-planner.webp', 'price_minor' => 23456, 'name' => 'Owner title']);
    Product::query()->where('slug', 'study-plan')->update(['image' => 'https://example.org/owner-study.webp']);
    Product::query()->where('slug', 'poster-design')->update(['image' => '/images/store/brand-studio.webp']);
    $retired = Product::factory()->create(['kind' => 'service', 'image' => '/images/store/cinema/studio-notes-720.avif']);
    $custom = Product::factory()->create(['image' => '/images/store/new-merchant-photo.webp']);
    $edited = Product::query()->where('slug', 'client-brief')->firstOrFail();
    $edited->update(['image' => '/images/store/client-brief.webp']);
    DB::table('digital_files')->where('product_id', $edited->getKey())->update(['path' => 'private/owner-brief.pdf']);
    Storage::disk('local')->put('catalog/demo/weekly-planner.pdf', 'Owner file');
    DB::table('promotions')->delete();
    DB::table('bundle_items')->where('product_id', $weekly->getKey())->delete();

    $this->seed(CatalogImageSeeder::class);
    $products = DB::table('products')->orderBy('id')->get()->toJson();
    $this->seed([StoreDemoSeeder::class, CatalogImageSeeder::class]);

    expect(DB::table('products')->orderBy('id')->get()->toJson())->toBe($products)
        ->and($weekly->refresh()->image)->toBe('/images/catalog/weekly-planner.webp')
        ->and($weekly->price_minor)->toBe(23456)
        ->and($weekly->name)->toBe('Owner title')
        ->and(Product::query()->where('slug', 'study-plan')->value('image'))->toBe('https://example.org/owner-study.webp')
        ->and(Product::query()->where('slug', 'poster-design')->value('image'))->toBeNull()
        ->and($edited->refresh()->image)->toBeNull()
        ->and($retired->refresh()->image)->toBeNull()
        ->and($custom->refresh()->image)->toBe('/images/store/new-merchant-photo.webp')
        ->and(DB::table('digital_files')->where('product_id', $edited->getKey())->count())->toBe(1)
        ->and(Storage::disk('local')->get('catalog/demo/weekly-planner.pdf'))->toBe('Owner file')
        ->and(DB::table('bundle_items')->count())->toBe(1)
        ->and(DB::table('promotions')->count())->toBe(0);
});

it('retires the matching document excerpt when the owner replaces its source and keeps custom artwork', function (): void {
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id]);

    foreach (['weekly-planner' => null, 'client-brief' => '/images/merchant/brief.jpg'] as $slug => $customImage) {
        $product = Product::query()->where('slug', $slug)->firstOrFail();
        if ($customImage) {
            $product->update(['image' => $customImage]);
        }
        $oldId = DB::table('digital_files')->where('product_id', $product->getKey())->value('id');
        $this->post('/owner/manage/files', [
            'product_id' => $product->getKey(), 'replace_id' => $oldId, 'name' => 'New worksheet.txt',
            'file' => UploadedFile::fake()->createWithContent('new.txt', 'The new edition of the worksheet.'),
        ])->assertSessionHasNoErrors();

        expect($product->refresh()->image)->toBe($customImage);
    }
    $this->seed([StoreDemoSeeder::class, CatalogImageSeeder::class]);
    expect(Product::query()->where('slug', 'weekly-planner')->value('image'))->toBeNull()
        ->and(Product::query()->where('slug', 'client-brief')->value('image'))->toBe('/images/merchant/brief.jpg');
});
