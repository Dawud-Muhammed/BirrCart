<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Storefront\Catalog;
use App\Storefront\StoreLanguage;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as Page;
use stdClass;

final class StoreController extends Controller
{
    public function __construct(private readonly Catalog $catalog) {}

    public function home(Request $request): Page
    {
        $sections = $this->catalog->sections()->limit(60)->get();
        $linked = $this->catalog->visible()->whereIn('p.id', $sections->pluck('product_id')->filter())->get()->keyBy('id');
        $sections = $sections->filter(fn (stdClass $s): bool => ! $s->product_id || $linked->has($s->product_id))->map(fn (stdClass $s): array => [
            'slot' => $s->slot, 'title' => $s->title, 'title_am' => $s->title_am, 'body' => $s->body, 'body_am' => $s->body_am,
            'product' => $s->product_id ? $this->catalog->product($linked->get($s->product_id)) : null,
        ])->values();
        $products = $this->catalog->visible()->orderBy('p.id')->limit(8)->get()->map($this->catalog->product(...));
        $withProducts = $sections->whereNotNull('product');
        $feature = $withProducts->firstWhere('slot', 'weekly_pack') ?? $withProducts->firstWhere('slot', 'featured');
        $hero = $feature['product'] ?? $products->first();

        return Inertia::render('store/Home', [
            'sections' => $sections,
            'products' => $products,
            'availableKinds' => DB::table('products')->where('active', true)->distinct()->orderBy('kind')->pluck('kind'),
            'featuredSectionIndex' => $feature === null ? null : $sections->search($feature),
            'featuredComponents' => ($hero['kind'] ?? null) === 'bundle' ? $this->catalog->bundleContents($hero['id']) : [],
            'deals' => DB::query()->fromSub($this->catalog->visible(), 'catalog')->whereColumn('selling_minor', '<', 'price_minor')->orderBy('id')->limit(4)->get()->map($this->catalog->product(...)),
            'canonical' => $request->url(),
        ]);
    }

    public function browse(Request $request): Page
    {
        $input = $request->validate([
            'q' => ['nullable', 'string', 'max:120'], 'category' => ['nullable', 'string', 'max:150'],
            'kind' => ['nullable', Rule::in(['physical', 'digital', 'service', 'bundle'])],
            'sort' => ['nullable', Rule::in(['featured', 'name', 'price-asc', 'price-desc'])],
            'page' => ['nullable', 'integer', 'min:1', 'max:1000000'],
        ]);
        $scope = $request->path();
        $kind = match ($scope) {
            'digital-products' => 'digital', 'services' => 'service', default => $input['kind'] ?? '',
        };
        $category = $input['category'] ?? '';
        $term = trim($input['q'] ?? '');
        $sort = $input['sort'] ?? 'featured';
        $categories = DB::table('products')->where('active', true)->when($kind, fn (Builder $q) => $q->where('kind', $kind))
            ->select('category')->distinct()->orderBy('category')->pluck('category');
        $query = $this->catalog->visible()->when($kind, fn (Builder $q) => $q->where('p.kind', $kind))
            ->when($category, fn (Builder $q) => $q->where('p.category', $category));
        if ($term !== '') {
            $search = '%'.addcslashes($term, '\\%_').'%';
            $query->where(function (Builder $q) use ($search): void {
                foreach (['name', 'name_am', 'description', 'description_am', 'category'] as $column) {
                    $q->orWhere('p.'.$column, 'ilike', $search);
                }
            });
        }
        match ($sort) {
            'price-asc' => $query->orderBy('selling_minor'),
            'price-desc' => $query->orderByDesc('selling_minor'),
            'name' => $query->orderBy('p.name'),
            default => $query,
        };
        $products = $query->orderBy('p.id')->paginate(12)->withQueryString()->through($this->catalog->product(...));

        $canonicalQuery = array_filter([
            'q' => $term, 'category' => $category,
            'kind' => in_array($scope, ['shop', 'search'], true) ? $kind : '',
            'sort' => $sort !== 'featured' ? $sort : '', 'page' => $products->currentPage() > 1 ? $products->currentPage() : '',
        ], fn ($value): bool => $value !== '');

        return Inertia::render('store/Browse', [
            'scope' => $scope, 'products' => $products, 'categories' => $categories,
            'filters' => ['q' => $term, 'category' => $category, 'kind' => $kind, 'sort' => $sort],
            'canonical' => $request->url().($canonicalQuery ? '?'.http_build_query($canonicalQuery) : ''),
        ]);
    }

    public function product(Request $request, string $slug): Page
    {
        $product = $this->catalog->visible()->where('p.slug', $slug)->first();
        abort_unless($product !== null, 404);
        $parts = $product->kind === 'bundle' ? $this->catalog->bundleContents($product->id) : collect();

        return Inertia::render('store/Product', [
            'product' => $this->catalog->product($product), 'parts' => $parts, 'canonical' => $request->url(),
            'files' => $product->kind === 'digital' ? DB::table('digital_files')->where('product_id', $product->id)->where('active', true)->orderBy('id')->pluck('name') : [],
        ]);
    }

    public function info(Request $request): Page
    {
        return Inertia::render('store/Info', ['section' => $request->path(), 'canonical' => $request->url()]);
    }

    public function language(Request $request, string $lang): RedirectResponse
    {
        $request->session()->put('locale', $lang);
        $target = $request->input('return_to');
        if (! is_string($target)) {
            $previous = (string) $request->headers->get('referer');
            $origin = $request->getSchemeAndHttpHost();
            $target = str_starts_with($previous, $origin.'/') ? substr($previous, strlen($origin)) : '/';
        }
        if (! str_starts_with($target, '/') || str_starts_with($target, '//') || str_contains($target, '\\') || preg_match('/[[:cntrl:]]/', $target)) {
            $target = '/';
        }

        Cookie::queue(StoreLanguage::cookie($lang));

        return redirect()->to($target, 303);
    }

    public function sitemap(): Response
    {
        if (! config('store.indexable', false)) {
            return response('', 404, ['X-Robots-Tag' => 'noindex']);
        }
        $paths = collect(['/', '/shop', '/digital-products', '/services', '/affiliate-program', '/about', '/contact', '/privacy', '/support'])
            ->concat(DB::table('products')->where('active', true)->orderBy('id')->pluck('slug')->map(fn (string $s): string => '/products/'.rawurlencode($s)));
        $urls = $paths->map(fn (string $p): string => '<url><loc>'.htmlspecialchars(url($p), ENT_XML1 | ENT_QUOTES, 'UTF-8').'</loc></url>')->join('');

        return response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.$urls.'</urlset>', 200, ['Content-Type' => 'application/xml']);
    }
}
