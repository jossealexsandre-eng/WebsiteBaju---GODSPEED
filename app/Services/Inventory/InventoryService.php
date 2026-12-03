<?php

namespace App\Services\Inventory;

use App\Models\AuditLog;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\ProductVariant;
use App\Models\StockReservation;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    /**
     * Lock variants in ascending ID order inside an active transaction and create stock reservations.
     *
     * @param  array<int, array{variant_id: int, quantity: int}>  $requested
     */
    public function reserveForOrder(Order $order, array $requested, Carbon $expiresAt): void
    {
        $sorted = collect($requested)->sortBy('variant_id')->values();
        $variantIds = $sorted->pluck('variant_id')->all();

        $lockedVariants = ProductVariant::query()
            ->whereIn('id', $variantIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        foreach ($sorted as $row) {
            /** @var ProductVariant|null $variant */
            $variant = $lockedVariants->get($row['variant_id']);
            $qty = (int) $row['quantity'];

            if (! $variant || ! $variant->is_active) {
                throw ValidationException::withMessages([
                    'cart' => 'Salah satu varian produk tidak lagi tersedia.',
                ]);
            }

            $available = $variant->stock_on_hand - $variant->stock_reserved;
            if ($available < $qty) {
                throw ValidationException::withMessages([
                    'cart' => "Stok untuk SKU {$variant->sku} tidak mencukupi (tersisa {$available} unit).",
                ]);
            }

            $variant->stock_reserved += $qty;
            $variant->save();

            StockReservation::create([
                'order_id' => $order->id,
                'product_variant_id' => $variant->id,
                'quantity' => $qty,
                'status' => 'active',
                'expires_at' => $expiresAt,
            ]);
        }
    }

    /**
     * Consume active reservations once upon verified payment success.
     * Returns false when reservations were already released/expired (late payment requires human review).
     */
    public function consumeReservationsForOrder(Order $order): bool
    {
        return DB::transaction(function () use ($order): bool {
            $reservations = StockReservation::query()
                ->where('order_id', $order->id)
                ->orderBy('product_variant_id')
                ->lockForUpdate()
                ->get();

            if ($reservations->isEmpty()) {
                return false;
            }

            // Already consumed on an earlier verified event: idempotent success.
            if ($reservations->every(fn (StockReservation $r) => $r->status === 'consumed')) {
                return true;
            }

            // If any reservation was already released/expired, do not silently oversell.
            if ($reservations->contains(fn (StockReservation $r) => in_array($r->status, ['released', 'expired'], true))) {
                return false;
            }

            $variantIds = $reservations->pluck('product_variant_id')->all();
            $variants = ProductVariant::query()
                ->whereIn('id', $variantIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($reservations as $reservation) {
                if ($reservation->status !== 'active') {
                    continue;
                }

                $variant = $variants->get($reservation->product_variant_id);
                if (! $variant || $variant->stock_on_hand < $reservation->quantity || $variant->stock_reserved < $reservation->quantity) {
                    return false;
                }

                $variant->stock_on_hand -= $reservation->quantity;
                $variant->stock_reserved -= $reservation->quantity;
                $variant->save();

                $reservation->update([
                    'status' => 'consumed',
                    'consumed_at' => now(),
                ]);

                InventoryMovement::create([
                    'product_variant_id' => $variant->id,
                    'quantity_delta' => -$reservation->quantity,
                    'movement_type' => 'order_consumed',
                    'reference_type' => Order::class,
                    'reference_id' => $order->id,
                    'actor_id' => null,
                    'reason' => "Pembayaran terverifikasi untuk pesanan {$order->order_number}",
                ]);
            }

            return true;
        });
    }

    /**
     * Release active reservations once on confirmed expiry or cancellation.
     */
    public function releaseReservationsForOrder(Order $order, string $targetStatus = 'released'): void
    {
        DB::transaction(function () use ($order, $targetStatus): void {
            $reservations = StockReservation::query()
                ->where('order_id', $order->id)
                ->where('status', 'active')
                ->orderBy('product_variant_id')
                ->lockForUpdate()
                ->get();

            if ($reservations->isEmpty()) {
                return;
            }

            $variantIds = $reservations->pluck('product_variant_id')->all();
            $variants = ProductVariant::query()
                ->whereIn('id', $variantIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($reservations as $reservation) {
                $variant = $variants->get($reservation->product_variant_id);
                if ($variant) {
                    $variant->stock_reserved = max(0, $variant->stock_reserved - $reservation->quantity);
                    $variant->save();
                }

                $reservation->update([
                    'status' => $targetStatus,
                    'released_at' => now(),
                ]);
            }
        });
    }

    public function adjustStockByAdmin(ProductVariant $variant, int $newStockOnHand, string $reason, int $actorId): ProductVariant
    {
        if ($newStockOnHand < 0) {
            throw ValidationException::withMessages([
                'stock_on_hand' => 'Stok tidak boleh bernilai negatif.',
            ]);
        }

        return DB::transaction(function () use ($variant, $newStockOnHand, $reason, $actorId): ProductVariant {
            $locked = ProductVariant::query()->whereKey($variant->id)->lockForUpdate()->firstOrFail();

            if ($newStockOnHand < $locked->stock_reserved) {
                throw ValidationException::withMessages([
                    'stock_on_hand' => "Stok fisik tidak boleh kurang dari jumlah yang sedang direservasi ({$locked->stock_reserved} unit).",
                ]);
            }

            $oldStock = $locked->stock_on_hand;
            $delta = $newStockOnHand - $oldStock;

            if ($delta === 0) {
                return $locked;
            }

            $locked->stock_on_hand = $newStockOnHand;
            $locked->save();

            InventoryMovement::create([
                'product_variant_id' => $locked->id,
                'quantity_delta' => $delta,
                'movement_type' => 'admin_adjust',
                'reference_type' => ProductVariant::class,
                'reference_id' => $locked->id,
                'actor_id' => $actorId,
                'reason' => $reason,
            ]);

            AuditLog::record(
                $actorId,
                'inventory.adjusted',
                ProductVariant::class,
                $locked->id,
                ['stock_on_hand' => $oldStock],
                ['stock_on_hand' => $newStockOnHand, 'reason' => $reason],
            );

            return $locked;
        });
    }
}
