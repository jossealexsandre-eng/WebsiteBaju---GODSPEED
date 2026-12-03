<?php

namespace App\Services\Order;

use App\Enums\OrderStatus;
use App\Models\Address;
use App\Models\Cart;
use App\Models\CouponRedemption;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\ShippingRate;
use App\Models\User;
use App\Services\Inventory\InventoryService;
use App\Services\Pricing\PricingService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private readonly PricingService $pricingService,
        private readonly InventoryService $inventoryService,
    ) {}

    /**
     * Create an order atomically inside a MySQL transaction with stock locking and immutable snapshots.
     * DOKU Checkout API is intentionally invoked AFTER this transaction commits.
     *
     * @param  array{
     *   recipient_name: string,
     *   phone: string,
     *   province: string,
     *   city: string,
     *   district: string,
     *   postal_code: string,
     *   detail: string,
     *   label?: ?string
     * }  $addressData
     */
    public function createOrderFromCart(
        User $user,
        array $addressData,
        int $shippingRateId,
        ?string $couponCode = null,
        ?string $notes = null,
        bool $saveAddress = false,
    ): Order {
        $shippingRate = ShippingRate::query()
            ->with('zone')
            ->where('id', $shippingRateId)
            ->where('is_active', true)
            ->whereHas('zone', fn ($q) => $q->where('is_active', true))
            ->first();

        if (! $shippingRate) {
            throw ValidationException::withMessages([
                'shipping_rate_id' => 'Metode pengiriman yang dipilih tidak tersedia.',
            ]);
        }

        return DB::transaction(function () use ($user, $addressData, $shippingRate, $couponCode, $notes, $saveAddress): Order {
            $cart = Cart::query()
                ->where('user_id', $user->id)
                ->with(['items.variant.product.images'])
                ->first();

            if (! $cart || $cart->items->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => 'Keranjang belanja Anda kosong.',
                ]);
            }

            $lines = [];
            $reservePayload = [];

            foreach ($cart->items as $item) {
                if (! $item->variant || ! $item->variant->is_active || ! $item->variant->product || $item->variant->product->status !== 'active') {
                    throw ValidationException::withMessages([
                        'cart' => 'Salah satu produk di keranjang tidak lagi aktif. Muat ulang keranjang Anda.',
                    ]);
                }

                $lines[] = [
                    'variant' => $item->variant,
                    'product' => $item->variant->product,
                    'quantity' => $item->quantity,
                ];

                $reservePayload[] = [
                    'variant_id' => $item->variant->id,
                    'quantity' => $item->quantity,
                ];
            }

            $totals = $this->pricingService->calculateCartTotals(
                $lines,
                (int) $shippingRate->amount,
                $couponCode,
                $user,
            );

            if ($couponCode !== null && trim($couponCode) !== '' && $totals['coupon'] === null) {
                throw ValidationException::withMessages([
                    'coupon_code' => $totals['coupon_error'] ?? 'Kode kupon tidak valid.',
                ]);
            }

            $ttlMinutes = max(15, (int) config('services.godspeed.reservation_ttl_minutes', 60));
            $expiresAt = now()->addMinutes($ttlMinutes);

            $orderNumber = $this->generateOrderNumber();

            $shippingLabel = sprintf(
                '%s (%s) %d-%d hari',
                $shippingRate->name,
                $shippingRate->zone->name,
                $shippingRate->estimated_days_min,
                $shippingRate->estimated_days_max,
            );

            $order = Order::create([
                'order_number' => $orderNumber,
                'user_id' => $user->id,
                'shipping_rate_id' => $shippingRate->id,
                'shipping_method_snapshot' => $shippingLabel,
                'subtotal' => $totals['subtotal'],
                'promo_discount' => $totals['promo_discount'],
                'coupon_discount' => $totals['coupon_discount'],
                'shipping_cost' => $totals['shipping_cost'],
                'tax_amount' => $totals['tax_amount'],
                'grand_total' => $totals['grand_total'],
                'currency' => 'IDR',
                'discount_code' => $totals['coupon']?->code,
                'status' => OrderStatus::PendingPayment->value,
                'notes' => $notes,
                'payment_expires_at' => $expiresAt,
                'placed_at' => now(),
            ]);

            $this->inventoryService->reserveForOrder($order, $reservePayload, $expiresAt);

            foreach ($totals['lines'] as $line) {
                /** @var \App\Models\Product $product */
                $product = $line['product'];
                /** @var \App\Models\ProductVariant $variant */
                $variant = $line['variant'];
                $primaryImg = $product->images->first();

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variant->id,
                    'product_name_snapshot' => $product->name,
                    'sku_snapshot' => $variant->sku,
                    'size_snapshot' => $variant->size,
                    'color_snapshot' => $variant->color,
                    'image_url_snapshot' => $primaryImg?->image_url,
                    'unit_price' => $line['unit_price'],
                    'unit_discount' => $line['unit_discount'],
                    'quantity' => $line['quantity'],
                    'line_total' => $line['line_total'],
                    'promotion_id' => $line['promotion']?->id,
                ]);
            }

            OrderAddress::create([
                'order_id' => $order->id,
                'label' => $addressData['label'] ?? 'Utama',
                'recipient_name' => $addressData['recipient_name'],
                'phone' => $addressData['phone'],
                'province' => $addressData['province'],
                'city' => $addressData['city'],
                'district' => $addressData['district'],
                'postal_code' => $addressData['postal_code'],
                'detail' => $addressData['detail'],
            ]);

            if ($totals['coupon'] !== null && $totals['coupon_discount'] > 0) {
                CouponRedemption::create([
                    'coupon_id' => $totals['coupon']->id,
                    'order_id' => $order->id,
                    'user_id' => $user->id,
                    'discount_amount' => $totals['coupon_discount'],
                    'status' => 'reserved',
                ]);
            }

            if ($saveAddress) {
                $hasDefault = Address::query()->where('user_id', $user->id)->where('is_default', true)->exists();
                Address::create([
                    'user_id' => $user->id,
                    'label' => $addressData['label'] ?? 'Utama',
                    'recipient_name' => $addressData['recipient_name'],
                    'phone' => $addressData['phone'],
                    'province' => $addressData['province'],
                    'city' => $addressData['city'],
                    'district' => $addressData['district'],
                    'postal_code' => $addressData['postal_code'],
                    'detail' => $addressData['detail'],
                    'is_default' => ! $hasDefault,
                ]);
            }

            $cart->items()->delete();

            return $order->load(['items', 'address']);
        });
    }

    public function expireOrder(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== OrderStatus::PendingPayment->value) {
                return;
            }

            $this->inventoryService->releaseReservationsForOrder($locked, 'expired');

            $locked->update([
                'status' => OrderStatus::Expired->value,
                'cancelled_at' => now(),
            ]);

            CouponRedemption::query()
                ->where('order_id', $locked->id)
                ->where('status', 'reserved')
                ->update(['status' => 'released']);

            $locked->payments()
                ->where('status', 'pending')
                ->update(['status' => 'expired']);
        });
    }

    public function cancelPendingOrder(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== OrderStatus::PendingPayment->value) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya pesanan yang masih menunggu pembayaran yang dapat dibatalkan.',
                ]);
            }

            $this->inventoryService->releaseReservationsForOrder($locked, 'released');

            $locked->update([
                'status' => OrderStatus::Cancelled->value,
                'cancelled_at' => now(),
            ]);

            CouponRedemption::query()
                ->where('order_id', $locked->id)
                ->where('status', 'reserved')
                ->update(['status' => 'released']);

            $locked->payments()
                ->where('status', 'pending')
                ->update(['status' => 'expired']);
        });
    }

    private function generateOrderNumber(): string
    {
        // Alphanumeric + hyphen only to stay compatible with all DOKU payment channels.
        do {
            $candidate = 'GS-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));
        } while (Order::query()->where('order_number', $candidate)->exists());

        return $candidate;
    }
}
