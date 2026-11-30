<?php

use Database\Seeders\StoreDemoSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Page;

beforeEach(function (): void {
    $this->withoutVite();
    Storage::fake('local');
    $this->seed(StoreDemoSeeder::class);
});

it('renders scheduled and active homepage selections and hides expired promotions', function (): void {
    $this->get('/')->assertOk()->assertInertia(fn (Page $p) => $p->component('store/Home')
        ->where('sections.0.product.slug', 'studio-desk-pack')->has('deals', 1));
    DB::table('promotions')->update(['ends_at' => now()->subMinute()]);
    DB::table('homepage_sections')->where('slot', 'weekly_pack')->update(['starts_at' => now()->addDay()]);
    $this->get('/')->assertInertia(fn (Page $p) => $p->has('deals', 0)->where('sections.0.slot', 'featured'));
});

it('searches translations, filters kinds, sorts exact prices and excludes retired listings', function (): void {
    DB::table('products')->where('slug', 'study-plan')->update(['active' => false]);
    $this->get('/search?q='.urlencode('የእቅድ ቅጽ'))->assertInertia(fn (Page $p) => $p->where('products.data.0.slug', 'studio-desk-pack'));
    $this->get('/digital-products?category=Students')->assertInertia(fn (Page $p) => $p->where('products.total', 0));
    $this->get('/products/study-plan')->assertNotFound();
    $this->get('/shop?kind=digital&sort=price-asc&ref=tracked')->assertInertia(fn (Page $p) => $p
        ->where('products.data.0.slug', 'stock-worksheet')->where('products.data.0.selling_minor', 10000)
        ->where('canonical', fn (string $url): bool => str_ends_with($url, '/shop?kind=digital&sort=price-asc')));
    $this->get('/services')->assertInertia(fn (Page $p) => $p->where('products.total', 8));
});

it('shows bundle contents and lists only public file metadata on product pages', function (): void {
    $this->get('/products/studio-desk-pack')->assertInertia(fn (Page $p) => $p->where('product.selling_minor', 54000)->has('parts', 2));
    $this->get('/products/weekly-planner')->assertOk()->assertDontSee('catalog/demo')->assertInertia(fn (Page $p) => $p
        ->where('files.0', 'Weekly Planner.pdf')->where('product.details.format', 'A4 PDF · English'));
    Storage::disk('local')->assertExists('catalog/demo/weekly-planner.pdf');
    expect(Storage::disk('local')->get('catalog/demo/weekly-planner.pdf'))->toStartWith('%PDF');
    $this->seed(StoreDemoSeeder::class);
    expect(DB::table('digital_files')->count())->toBe(6);
});

it('switches language and publishes a catalog-only sitemap when indexing is enabled', function (): void {
    $this->post('/language/am')->assertSessionHas('locale', 'am');
    $this->get('/contact')->assertInertia(fn (Page $p) => $p->where('locale', 'am')->where('section', 'contact'));
    config(['store.indexable' => false]);
    $this->get('/sitemap.xml')->assertNotFound();
    config(['store.indexable' => true]);
    DB::table('products')->where('slug', 'weekly-planner')->update(['active' => false]);
    $this->get('/sitemap.xml')->assertOk()->assertSee('/products/studio-notebook')->assertDontSee('weekly-planner')->assertDontSee('/account')->assertDontSee('/orders');
});

it('keeps bounded query counts when loading the catalog, homepage and digital detail', function (): void {
    foreach (['/' => 10, '/shop' => 8, '/products/weekly-planner' => 6] as $path => $budget) {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->get($path)->assertOk();
        $queries = DB::getQueryLog();
        DB::disableQueryLog();
        expect(count($queries))->toBeLessThanOrEqual($budget);
    }
});

it('remembers a language choice, honors the browser preference and keeps the shopper on a local page', function (): void {
    $this->withHeader('Accept-Language', 'am-ET, en;q=0.3')->get('/support')
        ->assertInertia(fn (Page $p) => $p->where('locale', 'am'));

    $this->post('/language/en', ['return_to' => '/shop?kind=digital#results'])->assertStatus(303)
        ->assertRedirect('/shop?kind=digital#results')->assertSessionHas('locale', 'en')
        ->assertPlainCookie('birrcart_language', 'en');

    $this->from('https://elsewhere.invalid/example')->post('/language/am')->assertRedirect('/');
    $this->post('/language/en', ['return_to' => '//elsewhere.invalid'])->assertRedirect('/');

    $this->withUnencryptedCookie('birrcart_language', 'am')->get('/login')
        ->assertInertia(fn (Page $p) => $p->where('locale', 'am'));
});

it('changes the language on an unmatched URL before a store session or JavaScript is available', function (): void {
    $this->get('/missing-language-check?view_language=am')->assertNotFound()
        ->assertPlainCookie('birrcart_language', 'am')->assertSee('<html lang="am"', false);
    $this->withUnencryptedCookie('birrcart_language', 'am')->get('/missing-language-check')
        ->assertNotFound()->assertSee('<html lang="am"', false);
    $this->get('/missing-language-check?view_language=en')->assertNotFound()
        ->assertPlainCookie('birrcart_language', 'en')->assertSee('<html lang="en"', false);
});
