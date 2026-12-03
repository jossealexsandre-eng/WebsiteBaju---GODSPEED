<?php

namespace App\Services\Pricing;

use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class PricingService
{
    /**
     * Resolve the single best live promotion for a product at server time.
     *
     * @param  Collection<int, Promotion>|null  $preloadedPromotions
     * @return array{original_price: int, final_price: int, unit_discount: int, has_promo: bool, promotion: ?Promotion}
     */
    public function resolveProductPricing(
        Product $product,
        ?ProductVariant $variant = null,
        ?Collection $preloadedPromotions = null,
        ?Carbon $at = null,
    ): array {
        $now = $at ?? now();
        $originalPrice = $variant ? $variant->effectivePrice($product) : (int) $product->base_price;

        $promotions = $preloadedPromotions !== null
            ? $preloadedPromotions->filter(fn (Promotion $promo) => $promo->products->contains('id', $product->id))
            : $product->promotions()->live($now)->get();

        $bestPromo = null;
        $bestDiscount = 0;

        foreach ($promotions as $promo) {
            if (! $this->isPromotionLiveAt($promo, $now)) {
                continue;
            }
            $discount = $promo->calculateUnitDiscount($originalPrice);
            if ($discount > $bestDiscount || ($discount === $bestDiscount && $bestPromo && $promo->priority > $bestPromo->priority)) {
                $bestDiscount = $discount;
                $bestPromo = $promo;
            }
        }

        $finalPrice = max(0, $originalPrice - $bestDiscount);

        return [
            'original_price' => $originalPrice,
            'final_price' => $finalPrice,
            'unit_discount' => $bestDiscount,
            'has_promo' => $bestDiscount > 0 && $bestPromo !== null,
            'promotion' => $bestPromo,
        ];
    }

    public function isPromotionLiveAt(Promotion $promo, Carbon $at): bool
    {
        if (! $promo->is_active) {
            return false;
        }
        if ($promo->starts_at && $promo->starts_at->gt($at)) {
            return false;
        }
        if ($promo->ends_at && $promo->ends_at->lt($at)) {
            return false;
        }
        if ($promo->usage_cap !== null && $promo->usage_count >= $promo->usage_cap) {
            return false;
        }

        return true;
    }

    /**
     * Validate and compute coupon discount against eligible regular-price items only (no double-stacking with flash/sale promos).
     *
     * @return array{valid: bool, message: ?string, coupon: ?Coupon, discount: int}
     */
    public function evaluateCoupon(
        ?string $rawCode,
        int $regularEligibleSubtotal,
        int $orderSubtotalAfterPromo,
        ?User $user = null,
        ?Carbon $at = null,
    ): array {
        $code = strtoupper(trim((string) $rawCode));
        if ($code === '') {
            return ['valid' => false, 'message' => null, 'coupon' => null, 'discount' => 0];
        }

        $now = $at ?? now();
        $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [$code])->first();

        if (! $coupon || ! $coupon->is_active) {
            return ['valid' => false, 'message' => 'Kode kupon tidak ditemukan atau sudah tidak aktif.', 'coupon' => null, 'discount' => 0];
        }

        if ($coupon->starts_at && $coupon->starts_at->gt($now)) {
            return ['valid' => false, 'message' => 'Kode kupon belum memasuki periode berlaku.', 'coupon' => null, 'discount' => 0];
        }

        if ($coupon->ends_at && $coupon->ends_at->lt($now)) {
            return ['valid' => false, 'message' => 'Kode kupon sudah kedaluwarsa.', 'coupon' => null, 'discount' => 0];
        }

        if ($orderSubtotalAfterPromo < (int) $coupon->min_spend) {
            $minFormatted = 'Rp '.number_format((int) $coupon->min_spend, 0, ',', '.');

            return ['valid' => false, 'message' => "Minimum belanja untuk kupon ini adalah {$minFormatted}.", 'coupon' => null, 'discount' => 0];
        }

        if ($regularEligibleSubtotal <= 0) {
            return ['valid' => false, 'message' => 'Kupon tidak dapat digabung dengan produk yang sedang promo/flash sale.', 'coupon' => null, 'discount' => 0];
        }

        if ($coupon->usage_limit !== null) {
            $usedTotal = $coupon->redemptions()->whereIn('status', ['reserved', 'redeemed'])->count();
            if ($usedTotal >= $coupon->usage_limit) {
                return ['valid' => false, 'message' => 'Kuota pemakaian kode kupon ini sudah habis.', 'coupon' => null, 'discount' => 0];
            }
        }

        if ($user && $coupon->per_user_limit !== null) {
            $usedByUser = $coupon->redemptions()
                ->where('user_id', $user->id)
                ->whereIn('status', ['reserved', 'redeemed'])
                ->count();
            if ($usedByUser >= $coupon->per_user_limit) {
                return ['valid' => false, 'message' => 'Anda sudah mencapai batas penggunaan untuk kode kupon ini.', 'coupon' => null, 'discount' => 0];
            }
        }

        $discount = $coupon->type === 'percent'
            ? (int) floor(($regularEligibleSubtotal * max(0, min(95, (int) $coupon->amount))) / 100)
            : (int) max(0, (int) $coupon->amount);

        if ($coupon->max_discount !== null && $coupon->max_discount > 0) {
            $discount = min($discount, (int) $coupon->max_discount);
        }

        $discount = min($discount, $regularEligibleSubtotal);

        return [
            'valid' => true,
            'message' => null,
            'coupon' => $coupon,
            'discount' => $discount,
        ];
    }

    /**
     * Compute authoritative server-side order totals from line items, shipping cost, and optional coupon.
     *
     * @param  array<int, array{variant: ProductVariant, product: Product, quantity: int}>  $lines
     * @return array{
     *   lines: array<int, array<string, mixed>>,
     *   subtotal: int,
     *   promo_discount: int,
     *   coupon_discount: int,
     *   shipping_cost: int,
     *   tax_amount: int,
     *   grand_total: int,
     *   coupon: ?Coupon,
     *   coupon_error: ?string
     * }
     */
    public function calculateCartTotals(
        array $lines,
        int $shippingCost = 0,
        ?string $couponCode = null,
        ?User $user = null,
        ?Carbon $at = null,
    ): array {
        $now = $at ?? now();
        $livePromotions = Promotion::query()->live($now)->with('products:id')->get();

        $subtotal = 0;
        $promoDiscount = 0;
        $regularEligibleSubtotal = 0;
        $computedLines = [];

        foreach ($lines as $entry) {
            /** @var ProductVariant $variant */
            $variant = $entry['variant'];
            /** @var Product $product */
            $product = $entry['product'];
            $qty = max(1, (int) $entry['quantity']);

            $pricing = $this->resolveProductPricing($product, $variant, $livePromotions, $now);
            $lineOriginal = $pricing['original_price'] * $qty;
            $linePromoDiscount = $pricing['unit_discount'] * $qty;
            $lineTotal = max(0, $lineOriginal - $linePromoDiscount);

            $subtotal += $lineOriginal;
            $promoDiscount += $linePromoDiscount;

            if (! $pricing['has_promo']) {
                $regularEligibleSubtotal += $lineTotal;
            }

            $computedLines[] = [
                'product' => $product,
                'variant' => $variant,
                'quantity' => $qty,
                'unit_price' => $pricing['original_price'],
                'unit_discount' => $pricing['unit_discount'],
                'final_unit_price' => $pricing['final_price'],
                'line_total' => $lineTotal,
                'has_promo' => $pricing['has_promo'],
                'promotion' => $pricing['promotion'],
            ];
        }

        $afterPromoSubtotal = max(0, $subtotal - $promoDiscount);
        $couponResult = $this->evaluateCoupon($couponCode, $regularEligibleSubtotal, $afterPromoSubtotal, $user, $now);

        $couponDiscount = $couponResult['valid'] ? $couponResult['discount'] : 0;
        $safeShipping = max(0, $shippingCost);
        $taxAmount = 0;
        $grandTotal = max(0, $afterPromoSubtotal - $couponDiscount + $safeShipping + $taxAmount);

        return [
            'lines' => $computedLines,
            'subtotal' => $subtotal,
            'promo_discount' => $promoDiscount,
            'coupon_discount' => $couponDiscount,
            'shipping_cost' => $safeShipping,
            'tax_amount' => $taxAmount,
            'grand_total' => $grandTotal,
            'coupon' => $couponResult['coupon'],
            'coupon_error' => $couponResult['message'],
        ];
    }
}
