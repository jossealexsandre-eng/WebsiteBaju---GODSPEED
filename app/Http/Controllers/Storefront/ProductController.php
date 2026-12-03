<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Promotion;
use App\Models\Wishlist;
use App\Services\Catalog\ProductPresenter;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(private readonly ProductPresenter $presenter) {}

    public function show(Request $request, string $slug): Response
    {
        $product = Product::query()
            ->active()
            ->where('slug', $slug)
            ->with(['category', 'collections', 'images', 'variants'])
            ->firstOrFail();

        $livePromotions = Promotion::query()->live()->with('products:id')->get();
        $wishlistedIds = $request->user()
            ? Wishlist::query()->where('user_id', $request->user()->id)->pluck('product_id')->all()
            : [];

        $related = Product::query()
            ->active()
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->with(['category', 'images', 'variants'])
            ->limit(4)
            ->get()
            ->map(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds))
            ->values();

        return Inertia::render('product/show', [
            'product' => $this->presenter->detail($product, $livePromotions, $wishlistedIds),
            'relatedProducts' => $related,
        ]);
    }
}
