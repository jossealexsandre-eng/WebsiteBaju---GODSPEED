<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Services\Cart\CartService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function __construct(private readonly CartService $cartService) {}

    public function index(Request $request): Response
    {
        return Inertia::render('cart/index', [
            'cartData' => $this->cartService->serializeCart($request),
        ]);
    }

    public function storeItem(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ], [
            'variant_id.required' => 'Silakan pilih ukuran dan warna terlebih dahulu.',
            'quantity.min' => 'Jumlah minimal adalah 1 unit.',
        ]);

        $this->cartService->addItem($request, (int) $validated['variant_id'], (int) $validated['quantity']);

        return back()->with('success', 'Produk berhasil ditambahkan ke tas belanja.');
    }

    public function updateItem(Request $request, int $cartItemId): RedirectResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:50'],
        ]);

        $this->cartService->updateItemQuantity($request, $cartItemId, (int) $validated['quantity']);

        return back()->with('success', 'Keranjang diperbarui.');
    }

    public function destroyItem(Request $request, int $cartItemId): RedirectResponse
    {
        $this->cartService->removeItem($request, $cartItemId);

        return back()->with('success', 'Item dihapus dari keranjang.');
    }

    public function clear(Request $request): RedirectResponse
    {
        $this->cartService->clearCart($request);

        return back()->with('success', 'Keranjang dikosongkan.');
    }
}
