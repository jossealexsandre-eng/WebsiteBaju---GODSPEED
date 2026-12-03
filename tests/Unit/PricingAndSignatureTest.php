<?php

namespace Tests\Unit;

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Services\Payment\DokuSignature;
use App\Services\Pricing\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingAndSignatureTest extends TestCase
{
    use RefreshDatabase;

    public function test_doku_non_snap_signature_generation_and_webhook_verification(): void
    {
        $clientId = 'MCH-TEST-001';
        $secretKey = 'SK-TEST-SECRET-KEY';
        $requestId = 'req-12345678';
        $timestamp = now()->utc()->format('Y-m-d\TH:i:s\Z');
        $target = '/webhooks/doku';
        $rawBody = json_encode([
            'order' => ['invoice_number' => 'GS-20261119-ABC123', 'amount' => 450000, 'currency' => 'IDR'],
            'transaction' => ['status' => 'SUCCESS'],
        ], JSON_UNESCAPED_SLASHES);

        $digest = DokuSignature::digest($rawBody);
        $sig = DokuSignature::signPost($clientId, $requestId, $timestamp, $target, $digest, $secretKey);

        $valid = DokuSignature::verifyWebhook($rawBody, $clientId, $requestId, $timestamp, $sig, $target, $clientId, $secretKey);
        $this->assertTrue($valid['valid']);

        // Tampered body must fail digest/signature verification.
        $tampered = str_replace('450000', '1000', $rawBody);
        $invalidBody = DokuSignature::verifyWebhook($tampered, $clientId, $requestId, $timestamp, $sig, $target, $clientId, $secretKey);
        $this->assertFalse($invalidBody['valid']);
        $this->assertSame('signature_mismatch', $invalidBody['reason']);

        // Expired timestamp outside replay window must fail.
        $oldTs = now()->utc()->subHours(2)->format('Y-m-d\TH:i:s\Z');
        $oldSig = DokuSignature::signPost($clientId, $requestId, $oldTs, $target, $digest, $secretKey);
        $replayed = DokuSignature::verifyWebhook($rawBody, $clientId, $requestId, $oldTs, $oldSig, $target, $clientId, $secretKey, 900);
        $this->assertFalse($replayed['valid']);
        $this->assertSame('timestamp_out_of_window', $replayed['reason']);

        // GET Check Status signature format has no Digest line.
        $getSig = DokuSignature::signGet($clientId, $requestId, $timestamp, '/orders/v1/status/GS-1', $secretKey);
        $this->assertStringStartsWith('HMACSHA256=', $getSig);
    }

    public function test_server_pricing_enforces_promo_window_and_coupon_caps_without_double_stacking(): void
    {
        $cat = Category::create(['name' => 'Tops', 'slug' => 'tops', 'sort_order' => 1, 'is_active' => true]);

        $regularProduct = Product::create([
            'category_id' => $cat->id,
            'name' => 'Regular Tee',
            'slug' => 'regular-tee',
            'description' => 'Desc',
            'base_price' => 400000,
            'status' => 'active',
        ]);
        $regularVariant = ProductVariant::create([
            'product_id' => $regularProduct->id,
            'sku' => 'REG-001',
            'size' => 'M',
            'color' => 'Black',
            'stock_on_hand' => 10,
            'stock_reserved' => 0,
            'is_active' => true,
        ]);

        $promoProduct = Product::create([
            'category_id' => $cat->id,
            'name' => 'Flash Bomber',
            'slug' => 'flash-bomber',
            'description' => 'Desc',
            'base_price' => 800000,
            'status' => 'active',
        ]);
        $promoVariant = ProductVariant::create([
            'product_id' => $promoProduct->id,
            'sku' => 'FLS-001',
            'size' => 'L',
            'color' => 'Black',
            'stock_on_hand' => 10,
            'stock_reserved' => 0,
            'is_active' => true,
        ]);

        // Expired promotion must never discount.
        $expiredPromo = Promotion::create([
            'name' => 'Old Sale',
            'slug' => 'old-sale',
            'kind' => 'sale',
            'discount_type' => 'percent',
            'discount_value' => 50,
            'starts_at' => now()->subDays(5),
            'ends_at' => now()->subDay(),
            'is_active' => true,
        ]);
        $expiredPromo->products()->attach($regularProduct->id);

        // Live 25% flash sale on promoProduct.
        $liveFlash = Promotion::create([
            'name' => 'Live Flash',
            'slug' => 'live-flash',
            'kind' => 'flash',
            'discount_type' => 'percent',
            'discount_value' => 25,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addHours(4),
            'is_active' => true,
        ]);
        $liveFlash->products()->attach($promoProduct->id);

        // Coupon 20% capped at Rp 50.000, min spend Rp 300.000.
        Coupon::create([
            'code' => 'CAP50K',
            'type' => 'percent',
            'amount' => 20,
            'min_spend' => 300000,
            'max_discount' => 50000,
            'per_user_limit' => 2,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDay(),
            'is_active' => true,
        ]);

        // Expired coupon.
        Coupon::create([
            'code' => 'EXPIRED',
            'type' => 'fixed',
            'amount' => 100000,
            'min_spend' => 0,
            'starts_at' => now()->subDays(10),
            'ends_at' => now()->subDays(2),
            'is_active' => true,
        ]);

        $pricing = app(PricingService::class);

        $totals = $pricing->calculateCartTotals([
            ['product' => $regularProduct, 'variant' => $regularVariant, 'quantity' => 1],
            ['product' => $promoProduct, 'variant' => $promoVariant, 'quantity' => 1],
        ], 20000, 'CAP50K');

        $this->assertSame(1200000, $totals['subtotal']);
        $this->assertSame(200000, $totals['promo_discount']);
        // 20% of 400k regular item is 80k, capped at 50k; flash item excluded from coupon stacking.
        $this->assertSame(50000, $totals['coupon_discount']);
        $this->assertSame(20000, $totals['shipping_cost']);
        $this->assertSame(970000, $totals['grand_total']);

        // Expired coupon is rejected without changing grand total.
        $expiredTotals = $pricing->calculateCartTotals([
            ['product' => $regularProduct, 'variant' => $regularVariant, 'quantity' => 1],
        ], 20000, 'EXPIRED');

        $this->assertSame(0, $expiredTotals['coupon_discount']);
        $this->assertNotNull($expiredTotals['coupon_error']);
        $this->assertSame(420000, $expiredTotals['grand_total']);
    }
}
