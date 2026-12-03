<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\Promotion;
use App\Models\SiteSection;
use App\Models\Wishlist;
use App\Services\Catalog\ProductPresenter;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __construct(private readonly ProductPresenter $presenter) {}

    public function index(Request $request): Response
    {
        $now = now();
        $livePromotions = Promotion::query()->live($now)->with('products:id')->get();
        $wishlistedIds = $request->user()
            ? Wishlist::query()->where('user_id', $request->user()->id)->pluck('product_id')->all()
            : [];

        $sections = SiteSection::query()
            ->where('is_active', true)
            ->get()
            ->keyBy('key');

        $readyToWearModels = Product::query()
            ->active()
            ->where('is_featured', true)
            ->with(['category', 'images', 'variants'])
            ->orderByRaw("CASE WHEN label = 'bestseller' THEN 0 ELSE 1 END")
            ->orderBy('category_id')
            ->orderBy('id')
            ->limit(4)
            ->get();

        $readyToWearIds = $readyToWearModels->pluck('id')->all();
        $readyToWear = $readyToWearModels
            ->map(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds))
            ->values();

        $newArrivals = Product::query()
            ->active()
            ->where('is_new', true)
            ->whereNotIn('id', $readyToWearIds)
            ->with(['category', 'images', 'variants'])
            ->latest('id')
            ->limit(4)
            ->get()
            ->map(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds))
            ->values();

        $categories = Category::query()
            ->where('is_active', true)
            ->withCount(['products' => fn ($q) => $q->where('status', 'active')])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'description' => $c->description,
                'product_count' => $c->products_count,
            ]);

        $activeFlash = $livePromotions
            ->where('kind', 'flash')
            ->sortByDesc('priority')
            ->first();

        $flashProducts = collect();
        if ($activeFlash) {
            $flashProductIds = $activeFlash->products->pluck('id');
            $flashProducts = Product::query()
                ->active()
                ->whereIn('id', $flashProductIds)
                ->with(['category', 'images', 'variants'])
                ->limit(4)
                ->get()
                ->map(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds))
                ->values();
        }

        $hero = $sections->get('home_hero');
        $lookbook = $sections->get('home_lookbook');

        return Inertia::render('home/index', [
            'hero' => $hero ? [
                'title' => $hero->title,
                'subtitle' => $hero->subtitle,
                'body' => $hero->body,
                'image_url' => $hero->image_url,
                'mobile_image_url' => $hero->mobile_image_url ?? $hero->image_url,
                'cta_label' => $hero->cta_label,
                'cta_url' => $hero->cta_url,
                'photo_credit' => data_get($hero->meta_json, 'photo_credit'),
            ] : null,
            'lookbook' => $lookbook ? [
                'title' => $lookbook->title,
                'subtitle' => $lookbook->subtitle,
                'body' => $lookbook->body,
                'image_url' => $lookbook->image_url,
                'secondary_image_url' => data_get($lookbook->meta_json, 'secondary_image_url'),
                'secondary_alt' => data_get($lookbook->meta_json, 'secondary_alt', 'Lookbook editorial GodSpeed.'),
                'cta_label' => $lookbook->cta_label,
                'cta_url' => $lookbook->cta_url,
            ] : null,
            'readyToWear' => $readyToWear,
            'newArrivals' => $newArrivals,
            'categories' => $categories,
            'flashSale' => $activeFlash && $flashProducts->isNotEmpty() ? [
                'id' => $activeFlash->id,
                'name' => $activeFlash->name,
                'banner_text' => $activeFlash->banner_text,
                'discount_type' => $activeFlash->discount_type,
                'discount_value' => $activeFlash->discount_value,
                'starts_at' => $activeFlash->starts_at->toIso8601String(),
                'ends_at' => $activeFlash->ends_at->toIso8601String(),
                'server_now' => $now->toIso8601String(),
                'products' => $flashProducts,
            ] : null,
        ]);
    }
}
