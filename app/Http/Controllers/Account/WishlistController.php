<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Promotion;
use App\Models\Wishlist;
use App\Services\Catalog\ProductPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WishlistController extends Controller
{
    public function __construct(private readonly ProductPresenter $presenter) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $livePromotions = Promotion::query()->live()->with('products:id')->get();
        $wishlistedIds = Wishlist::query()->where('user_id', $user->id)->pluck('product_id')->all();

        $products = Product::query()
            ->active()
            ->whereIn('id', $wishlistedIds)
            ->with(['category', 'images', 'variants'])
            ->get()
            ->map(fn (Product $p) => $this->presenter->card($p, $livePromotions, $wishlistedIds))
            ->values();

        return Inertia::render('account/wishlist', [
            'products' => $products,
        ]);
    }

    public function toggle(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
        ]);

        $userId = $request->user()->id;
        $existing = Wishlist::query()
            ->where('user_id', $userId)
            ->where('product_id', $validated['product_id'])
            ->first();

        if ($existing) {
            $existing->delete();

            return back()->with('success', 'Dihapus dari daftar simpan.');
        }

        Wishlist::create([
            'user_id' => $userId,
            'product_id' => $validated['product_id'],
        ]);

        return back()->with('success', 'Disimpan ke wishlist.');
    }
}
