<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Collection;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Models\Wishlist;
use App\Services\Catalog\ProductPresenter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(private readonly ProductPresenter $presenter) {}

    public function shop(Request $request): Response
    {
        return $this->renderListing($request, null, null, 'SHOP ALL', 'Seluruh koleksi ready-to-wear dan aksesori GodSpeed.');
    }

    public function collection(Request $request, string $slug): Response
    {
        $collection = Collection::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        return $this->renderListing(
            $request,
            null,
            $collection,
            strtoupper($collection->name),
            $collection->description ?? "Koleksi {$collection->name} GodSpeed.",
        );
    }

    public function category(Request $request, string $slug): Response
    {
        $category = Category::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        return $this->renderListing(
            $request,
            $category,
            null,
            strtoupper($category->name),
            $category->description ?? "Kategori {$category->name} GodSpeed.",
        );
    }

    public function search(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $title = $q !== '' ? "HASIL PENCARIAN: \"{$q}\"" : 'PENCARIAN KATALOG';

        return $this->renderListing($request, null, null, $title, 'Temukan pakaian berdasarkan nama, bahan, atau kategori.');
    }

    private function renderListing(
        Request $request,
        ?Category $forcedCategory,
        ?Collection $forcedCollection,
        string $heading,
        string $subtitle,
    ): Response {
        $filters = [
            'q' => trim((string) $request->query('q', '')),
            'category' => $forcedCategory ? $forcedCategory->slug : trim((string) $request->query('category', '')),
            'collection' => $forcedCollection ? $forcedCollection->slug : trim((string) $request->query('collection', '')),
            'size' => trim((string) $request->query('size', '')),
            'color' => trim((string) $request->query('color', '')),
            'min_price' => $request->filled('min_price') ? max(0, (int) $request->query('min_price')) : null,
            'max_price' => $request->filled('max_price') ? max(0, (int) $request->query('max_price')) : null,
            'in_stock' => $request->boolean('in_stock'),
            'sort' => in_array($request->query('sort'), ['newest', 'price_asc', 'price_desc'], true)
                ? (string) $request->query('sort')
                : 'newest',
        ];

        $query = Product::query()
            ->active()
            ->with(['category', 'images', 'variants']);

        if ($filters['q'] !== '') {
            $term = '%'.mb_strtolower($filters['q']).'%';
            $query->where(function (Builder $q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(description) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(material) LIKE ?', [$term]);
            });
        }

        if ($filters['category'] !== '') {
            $query->whereHas('category', fn (Builder $q) => $q->where('slug', $filters['category']));
        }

        if ($filters['collection'] !== '') {
            if ($filters['collection'] === 'sale') {
                $livePromoProductIds = Promotion::query()
                    ->live()
                    ->with('products:id')
                    ->get()
                    ->flatMap(fn (Promotion $p) => $p->products->pluck('id'))
                    ->unique()
                    ->values();

                $query->where(function (Builder $q) use ($livePromoProductIds) {
                    $q->whereIn('id', $livePromoProductIds)
                        ->orWhereHas('collections', fn (Builder $c) => $c->where('slug', 'sale'));
                });
            } else {
                $query->whereHas('collections', fn (Builder $q) => $q->where('slug', $filters['collection']));
            }
        }

        if ($filters['size'] !== '') {
            $query->whereHas('variants', fn (Builder $q) => $q->where('is_active', true)->where('size', $filters['size']));
        }

        if ($filters['color'] !== '') {
            $query->whereHas('variants', fn (Builder $q) => $q->where('is_active', true)->where('color', $filters['color']));
        }

        if ($filters['min_price'] !== null) {
            $query->where('base_price', '>=', $filters['min_price']);
        }

        if ($filters['max_price'] !== null) {
            $query->where('base_price', '<=', $filters['max_price']);
        }

        if ($filters['in_stock']) {
            $query->whereHas('variants', fn (Builder $q) => $q->where('is_active', true)->whereRaw('stock_on_hand > stock_reserved'));
        }

        match ($filters['sort']) {
            'price_asc' => $query->orderBy('base_price', 'asc'),
            'price_desc' => $query->orderBy('base_price', 'desc'),
            default => $query->orderByDesc('is_new')->latest('id'),
        };

        $livePromotions = Promotion::query()->live()->with('products:id')->get();
        $wishlistedIds = $request->user()
            ? Wishlist::query()->where('user_id', $request->user()->id)->pluck('product_id')->all()
            : [];

        $paginated = $query->paginate(12)->withQueryString();
        $paginated->through(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds));

        $availableSizes = ProductVariant::query()
            ->where('is_active', true)
            ->distinct()
            ->pluck('size')
            ->values();

        $availableColors = ProductVariant::query()
            ->where('is_active', true)
            ->select('color', 'color_hex')
            ->distinct()
            ->orderBy('color')
            ->get();

        return Inertia::render('shop/index', [
            'heading' => $heading,
            'subtitle' => $subtitle,
            'bannerImage' => $forcedCollection?->banner_image,
            'activeCategory' => $forcedCategory?->only(['id', 'name', 'slug']),
            'activeCollection' => $forcedCollection?->only(['id', 'name', 'slug']),
            'products' => $paginated,
            'filters' => $filters,
            'facets' => [
                'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']),
                'collections' => Collection::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']),
                'sizes' => $availableSizes,
                'colors' => $availableColors,
            ],
        ]);
    }
}
