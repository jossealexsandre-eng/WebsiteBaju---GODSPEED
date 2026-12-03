<?php

namespace App\Services\Cart;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Pricing\PricingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CartService
{
    public const GUEST_KEY_SESSION = 'godspeed_guest_cart_key';

    public function __construct(private readonly PricingService $pricingService) {}

    public function getOrCreateGuestKey(Request $request): string
    {
        $key = $request->session()->get(self::GUEST_KEY_SESSION);
        if (! is_string($key) || strlen($key) < 32) {
            $key = Str::random(48);
            $request->session()->put(self::GUEST_KEY_SESSION, $key);
        }

        return $key;
    }

    public function resolveCart(Request $request, bool $create = false): ?Cart
    {
        $user = $request->user();

        if ($user) {
            $cart = Cart::query()->where('user_id', $user->id)->first();
            if (! $cart && $create) {
                $cart = Cart::create(['user_id' => $user->id]);
            }

            return $cart;
        }

        $guestKey = $create
            ? $this->getOrCreateGuestKey($request)
            : $request->session()->get(self::GUEST_KEY_SESSION);

        if (! is_string($guestKey) || $guestKey === '') {
            return null;
        }

        $cart = Cart::query()->where('guest_key', $guestKey)->whereNull('user_id')->first();
        if (! $cart && $create) {
            $cart = Cart::create([
                'guest_key' => $guestKey,
                'expires_at' => now()->addDays(14),
            ]);
        }

        return $cart;
    }

    public function addItem(Request $request, int $variantId, int $quantity): Cart
    {
        $quantity = max(1, $quantity);
        $variant = ProductVariant::query()->with('product')->findOrFail($variantId);

        if (! $variant->is_active || ! $variant->product || $variant->product->status !== 'active') {
            throw ValidationException::withMessages([
                'variant_id' => 'Varian produk ini sedang tidak tersedia.',
            ]);
        }

        $available = $variant->available_stock;
        if ($available <= 0) {
            throw ValidationException::withMessages([
                'variant_id' => 'Stok ukuran dan warna yang dipilih sedang habis.',
            ]);
        }

        $cart = $this->resolveCart($request, true);
        $existing = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('product_variant_id', $variant->id)
            ->first();

        $nextQty = ($existing?->quantity ?? 0) + $quantity;
        if ($nextQty > $available) {
            throw ValidationException::withMessages([
                'quantity' => "Jumlah melebihi stok tersedia ({$available} unit tersisa untuk varian ini).",
            ]);
        }

        CartItem::updateOrCreate(
            ['cart_id' => $cart->id, 'product_variant_id' => $variant->id],
            ['quantity' => $nextQty],
        );

        return $cart->fresh('items');
    }

    public function updateItemQuantity(Request $request, int $cartItemId, int $quantity): void
    {
        $cart = $this->resolveCart($request, false);
        if (! $cart) {
            return;
        }

        $item = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('id', $cartItemId)
            ->with('variant.product')
            ->firstOrFail();

        if ($quantity <= 0) {
            $item->delete();

            return;
        }

        $available = $item->variant?->available_stock ?? 0;
        if (! $item->variant || ! $item->variant->is_active || $item->variant->product?->status !== 'active' || $available <= 0) {
            $item->delete();
            throw ValidationException::withMessages([
                'quantity' => 'Produk ini sudah tidak tersedia dan telah dihapus dari keranjang.',
            ]);
        }

        if ($quantity > $available) {
            throw ValidationException::withMessages([
                'quantity' => "Stok tersedia hanya {$available} unit.",
            ]);
        }

        $item->update(['quantity' => $quantity]);
    }

    public function removeItem(Request $request, int $cartItemId): void
    {
        $cart = $this->resolveCart($request, false);
        if (! $cart) {
            return;
        }

        CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('id', $cartItemId)
            ->delete();
    }

    public function clearCart(Request $request): void
    {
        $cart = $this->resolveCart($request, false);
        if ($cart) {
            $cart->items()->delete();
        }
    }

    /**
     * Merge guest session cart into authenticated customer's DB cart on register/login.
     *
     * @return list<string> notices for capped or removed stale items
     */
    public function mergeGuestCartIntoUser(Request $request, User $user): array
    {
        $guestKey = $request->session()->get(self::GUEST_KEY_SESSION);
        if (! is_string($guestKey) || $guestKey === '') {
            return [];
        }

        $guestCart = Cart::query()
            ->where('guest_key', $guestKey)
            ->whereNull('user_id')
            ->with('items.variant.product')
            ->first();

        if (! $guestCart || $guestCart->items->isEmpty()) {
            $guestCart?->delete();
            $request->session()->forget(self::GUEST_KEY_SESSION);

            return [];
        }

        $notices = [];

        DB::transaction(function () use ($guestCart, $user, &$notices) {
            $userCart = Cart::firstOrCreate(['user_id' => $user->id]);

            foreach ($guestCart->items as $guestItem) {
                $variant = $guestItem->variant;
                if (! $variant || ! $variant->is_active || ! $variant->product || $variant->product->status !== 'active') {
                    $notices[] = 'Satu item yang sudah tidak tersedia dihapus saat menyinkronkan keranjang.';
                    continue;
                }

                $available = $variant->available_stock;
                if ($available <= 0) {
                    $notices[] = "{$variant->product->name} ({$variant->size}/{$variant->color}) habis stok dan dihapus dari keranjang.";
                    continue;
                }

                $existing = CartItem::query()
                    ->where('cart_id', $userCart->id)
                    ->where('product_variant_id', $variant->id)
                    ->first();

                $combined = ($existing?->quantity ?? 0) + $guestItem->quantity;
                $capped = min($combined, $available);

                if ($capped < $combined) {
                    $notices[] = "Jumlah {$variant->product->name} ({$variant->size}) disesuaikan ke stok maksimum ({$available}).";
                }

                CartItem::updateOrCreate(
                    ['cart_id' => $userCart->id, 'product_variant_id' => $variant->id],
                    ['quantity' => $capped],
                );
            }

            $guestCart->delete();
        });

        $request->session()->forget(self::GUEST_KEY_SESSION);

        return $notices;
    }

    /**
     * Build server-revalidated cart payload for Inertia shared props and cart/checkout screens.
     *
     * @return array<string, mixed>
     */
    public function serializeCart(Request $request, int $shippingCost = 0, ?string $couponCode = null): array
    {
        $cart = $this->resolveCart($request, false);
        if (! $cart) {
            return [
                'items' => [],
                'item_count' => 0,
                'subtotal' => 0,
                'promo_discount' => 0,
                'coupon_discount' => 0,
                'shipping_cost' => max(0, $shippingCost),
                'grand_total' => max(0, $shippingCost),
                'coupon_error' => null,
                'warnings' => [],
            ];
        }

        $cart->load([
            'items.variant.product.images',
            'items.variant.product.category',
        ]);

        $warnings = [];
        $validLines = [];

        foreach ($cart->items as $cartItem) {
            $variant = $cartItem->variant;
            $product = $variant?->product;

            if (! $variant || ! $variant->is_active || ! $product || $product->status !== 'active') {
                $warnings[] = 'Ada produk yang tidak lagi tersedia dan dihapus dari keranjang.';
                $cartItem->delete();
                continue;
            }

            $available = $variant->available_stock;
            if ($available <= 0) {
                $warnings[] = "{$product->name} ({$variant->size}/{$variant->color}) saat ini habis stok.";
                continue;
            }

            $qty = min($cartItem->quantity, $available);
            if ($qty !== $cartItem->quantity) {
                $cartItem->update(['quantity' => $qty]);
                $warnings[] = "Kuantitas {$product->name} ({$variant->size}) disesuaikan menjadi {$qty} sesuai sisa stok.";
            }

            $validLines[] = [
                'cart_item_id' => $cartItem->id,
                'variant' => $variant,
                'product' => $product,
                'quantity' => $qty,
            ];
        }

        $totals = $this->pricingService->calculateCartTotals(
            $validLines,
            $shippingCost,
            $couponCode,
            $request->user(),
        );

        $serializedItems = [];
        $itemCount = 0;

        foreach ($totals['lines'] as $index => $line) {
            $cartItemId = $validLines[$index]['cart_item_id'];
            /** @var \App\Models\Product $product */
            $product = $line['product'];
            /** @var \App\Models\ProductVariant $variant */
            $variant = $line['variant'];
            $primaryImg = $product->images->first();
            $itemCount += $line['quantity'];

            $serializedItems[] = [
                'id' => $cartItemId,
                'product_id' => $product->id,
                'product_slug' => $product->slug,
                'product_name' => $product->name,
                'category_name' => $product->category?->name,
                'variant_id' => $variant->id,
                'sku' => $variant->sku,
                'size' => $variant->size,
                'color' => $variant->color,
                'color_hex' => $variant->color_hex,
                'image_url' => $primaryImg?->image_url ?? '/images/fallback-garment.svg',
                'image_alt' => $primaryImg?->alt_text ?? $product->name,
                'unit_price' => $line['unit_price'],
                'unit_discount' => $line['unit_discount'],
                'final_unit_price' => $line['final_unit_price'],
                'has_promo' => $line['has_promo'],
                'promotion_name' => $line['promotion']?->name,
                'quantity' => $line['quantity'],
                'available_stock' => $variant->available_stock,
                'line_total' => $line['line_total'],
            ];
        }

        return [
            'items' => $serializedItems,
            'item_count' => $itemCount,
            'subtotal' => $totals['subtotal'],
            'promo_discount' => $totals['promo_discount'],
            'coupon_discount' => $totals['coupon_discount'],
            'shipping_cost' => $totals['shipping_cost'],
            'grand_total' => $totals['grand_total'],
            'coupon_code' => $totals['coupon']?->code,
            'coupon_error' => $totals['coupon_error'],
            'warnings' => $warnings,
        ];
    }
}
