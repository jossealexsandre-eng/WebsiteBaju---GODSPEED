<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ShippingRate;
use App\Models\User;
use App\Services\Order\OrderService;
use App\Services\Payment\DokuSignature;
use App\Services\Payment\MockPaymentGateway;
use App\Services\Payment\PaymentGatewayInterface;
use Database\Seeders\GodSpeedDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class CheckoutInventoryAndDokuTest extends TestCase
{
    use RefreshDatabase;

    private string $clientId = 'MCH-TEST-GODSPEED';

    private string $secretKey = 'SK-TEST-GODSPEED-SECRET';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(GodSpeedDemoSeeder::class);

        config()->set('services.doku.client_id', $this->clientId);
        config()->set('services.doku.secret_key', $this->secretKey);
        config()->set('services.doku.env', 'sandbox');

        $this->app->bind(PaymentGatewayInterface::class, MockPaymentGateway::class);
    }

    private function createCustomer(string $email): User
    {
        $user = new User;
        $user->name = 'Buyer '.$email;
        $user->email = $email;
        $user->password = Hash::make('Password123!');
        $user->role = 'customer';
        $user->status = 'active';
        $user->save();

        return $user;
    }

    private function sampleAddress(): array
    {
        return [
            'label' => 'Rumah',
            'recipient_name' => 'Budi Santoso',
            'phone' => '081234567890',
            'province' => 'DKI Jakarta',
            'city' => 'Jakarta Selatan',
            'district' => 'Kemang',
            'postal_code' => '12730',
            'detail' => 'Jl. Kemang Raya No. 10',
        ];
    }

    private function sendSignedDokuWebhook(string $invoiceNumber, int $amount, string $status, string $requestId, ?string $overrideSig = null)
    {
        $payload = json_encode([
            'order' => [
                'invoice_number' => $invoiceNumber,
                'amount' => $amount,
                'currency' => 'IDR',
            ],
            'transaction' => [
                'status' => $status,
                'date' => now()->utc()->format('Y-m-d\TH:i:s\Z'),
            ],
            'channel' => ['id' => 'VIRTUAL_ACCOUNT_BCA'],
        ], JSON_UNESCAPED_SLASHES);

        $timestamp = now()->utc()->format('Y-m-d\TH:i:s\Z');
        $digest = DokuSignature::digest($payload);
        $signature = $overrideSig ?? DokuSignature::signPost(
            $this->clientId,
            $requestId,
            $timestamp,
            '/webhooks/doku',
            $digest,
            $this->secretKey,
        );

        return $this->call(
            'POST',
            '/webhooks/doku',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_CLIENT_ID' => $this->clientId,
                'HTTP_REQUEST_ID' => $requestId,
                'HTTP_REQUEST_TIMESTAMP' => $timestamp,
                'HTTP_SIGNATURE' => $signature,
            ],
            $payload,
        );
    }

    public function test_concurrent_last_item_checkouts_cannot_oversell(): void
    {
        $variant = ProductVariant::query()->firstOrFail();
        $variant->update(['stock_on_hand' => 1, 'stock_reserved' => 0]);

        $rate = ShippingRate::query()->firstOrFail();
        $buyer1 = $this->createCustomer('buyer1@example.com');
        $buyer2 = $this->createCustomer('buyer2@example.com');

        $cart1 = Cart::create(['user_id' => $buyer1->id]);
        $cart1->items()->create(['product_variant_id' => $variant->id, 'quantity' => 1]);

        $cart2 = Cart::create(['user_id' => $buyer2->id]);
        $cart2->items()->create(['product_variant_id' => $variant->id, 'quantity' => 1]);

        $orderService = app(OrderService::class);
        $order1 = $orderService->createOrderFromCart($buyer1, $this->sampleAddress(), $rate->id);

        $this->assertSame(1, $variant->fresh()->stock_reserved);
        $this->assertSame(0, $variant->fresh()->available_stock);
        $this->assertSame(OrderStatus::PendingPayment->value, $order1->status);

        $this->expectException(ValidationException::class);
        $orderService->createOrderFromCart($buyer2, $this->sampleAddress(), $rate->id);
    }

    public function test_doku_webhook_security_idempotency_failed_handling_and_immutable_snapshots(): void
    {
        $product = Product::query()->where('slug', 'gs-essential-box-tee')->firstOrFail();
        $variant = $product->variants()->firstOrFail();
        $variant->update(['stock_on_hand' => 5, 'stock_reserved' => 0]);

        $rate = ShippingRate::query()->firstOrFail();
        $buyer = $this->createCustomer('checkout@example.com');

        $this->actingAs($buyer);
        $this->post('/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])->assertRedirect();

        // Client submits checkout; total must be computed solely on server.
        $checkoutRes = $this->post('/checkout', [
            ...$this->sampleAddress(),
            'shipping_rate_id' => $rate->id,
            'grand_total' => 1, // ignored malicious client field
        ]);

        $order = Order::query()->where('user_id', $buyer->id)->firstOrFail();
        $checkoutRes->assertRedirect(route('checkout.pay', ['order' => $order->order_number]));

        $expectedTotal = (249000 * 2) + (int) $rate->amount;
        $this->assertSame($expectedTotal, $order->grand_total);
        $this->assertSame(2, $variant->fresh()->stock_reserved);
        $this->assertSame(5, $variant->fresh()->stock_on_hand);

        // Initiate payment via test mock gateway (creates Payment record).
        $this->post("/checkout/pay/{$order->order_number}")->assertRedirect();
        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();

        // 1. Browser return URL alone must NEVER mark order paid.
        $this->get("/payment/return?order={$order->order_number}&status=SUCCESS")->assertOk();
        $this->assertSame(OrderStatus::PendingPayment->value, $order->fresh()->status);

        // 2. Wrong webhook signature must be rejected with 401.
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'SUCCESS', 'req-bad-1', 'HMACSHA256=INVALID')
            ->assertStatus(401);
        $this->assertSame(OrderStatus::PendingPayment->value, $order->fresh()->status);

        // 3. Transient DOKU Checkout FAILED attempt must NOT close or expire the order.
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'FAILED', 'req-fail-1')
            ->assertOk();
        $this->assertSame(OrderStatus::PendingPayment->value, $order->fresh()->status);
        $this->assertSame(2, $variant->fresh()->stock_reserved);

        // 4. Valid signed SUCCESS marks order paid and consumes stock ONCE.
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'SUCCESS', 'req-ok-1')
            ->assertOk();

        $this->assertSame(OrderStatus::Paid->value, $order->fresh()->status);
        $this->assertSame(3, $variant->fresh()->stock_on_hand);
        $this->assertSame(0, $variant->fresh()->stock_reserved);

        // 5. Duplicate SUCCESS webhook is idempotent and does NOT double-decrement stock.
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'SUCCESS', 'req-ok-1')
            ->assertOk();
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'SUCCESS', 'req-ok-2')
            ->assertOk();

        $this->assertSame(3, $variant->fresh()->stock_on_hand);
        $this->assertSame(0, $variant->fresh()->stock_reserved);

        // 6. Immutable order snapshot survives later admin edits to the product.
        $product->update(['name' => 'Edited Product Name', 'base_price' => 999000]);
        $item = $order->fresh('items')->items->first();
        $this->assertSame('GS Essential Box Tee', $item->product_name_snapshot);
        $this->assertSame(249000, $item->unit_price);
    }

    public function test_expiry_releases_reservation_once_and_late_success_flags_needs_review(): void
    {
        $variant = ProductVariant::query()->firstOrFail();
        $variant->update(['stock_on_hand' => 4, 'stock_reserved' => 0]);

        $rate = ShippingRate::query()->firstOrFail();
        $buyer = $this->createCustomer('late@example.com');
        $cart = Cart::create(['user_id' => $buyer->id]);
        $cart->items()->create(['product_variant_id' => $variant->id, 'quantity' => 2]);

        $orderService = app(OrderService::class);
        $order = $orderService->createOrderFromCart($buyer, $this->sampleAddress(), $rate->id);
        $payment = app(PaymentGatewayInterface::class)->createCheckoutPayment($order);

        $this->assertSame(2, $variant->fresh()->stock_reserved);

        // Expire order -> releases reservation back to 0 without consuming stock_on_hand.
        $orderService->expireOrder($order);
        $this->assertSame(OrderStatus::Expired->value, $order->fresh()->status);
        $this->assertSame(4, $variant->fresh()->stock_on_hand);
        $this->assertSame(0, $variant->fresh()->stock_reserved);

        // Late SUCCESS webhook arrives after expiry -> must mark needs_review, NOT silently oversell.
        $this->sendSignedDokuWebhook($payment->invoice_number, $order->grand_total, 'SUCCESS', 'req-late-1')
            ->assertOk();

        $this->assertSame(OrderStatus::NeedsReview->value, $order->fresh()->status);
        $this->assertSame(4, $variant->fresh()->stock_on_hand);
    }
}
