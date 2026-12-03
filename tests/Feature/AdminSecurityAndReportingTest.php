<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ShippingRate;
use App\Models\User;
use App\Services\Order\OrderService;
use Database\Seeders\GodSpeedDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSecurityAndReportingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(GodSpeedDemoSeeder::class);
    }

    private function makeUser(string $email, string $role): User
    {
        $u = new User;
        $u->name = ucfirst($role);
        $u->email = $email;
        $u->password = Hash::make('StrongPass123!');
        $u->role = $role;
        $u->status = 'active';
        $u->save();

        return $u;
    }

    public function test_customer_cannot_access_admin_or_another_users_order(): void
    {
        $customerA = $this->makeUser('a@example.com', 'customer');
        $customerB = $this->makeUser('b@example.com', 'customer');

        $this->actingAs($customerA)->get('/admin')->assertForbidden();
        $this->actingAs($customerA)->post('/admin/products', [])->assertForbidden();

        // Create order owned by customer B.
        $variant = ProductVariant::query()->firstOrFail();
        $rate = ShippingRate::query()->firstOrFail();
        $cart = Cart::create(['user_id' => $customerB->id]);
        $cart->items()->create(['product_variant_id' => $variant->id, 'quantity' => 1]);

        $orderB = app(OrderService::class)->createOrderFromCart($customerB, [
            'recipient_name' => 'Customer B',
            'phone' => '08111111111',
            'province' => 'DKI Jakarta',
            'city' => 'Jakarta Pusat',
            'district' => 'Menteng',
            'postal_code' => '10310',
            'detail' => 'Jl. Menteng 1',
        ], $rate->id);

        // Customer A cannot view or pay Customer B's order (no IDOR).
        $this->actingAs($customerA)->get("/account/orders/{$orderB->order_number}")->assertForbidden();
        $this->actingAs($customerA)->get("/checkout/pay/{$orderB->order_number}")->assertForbidden();
    }

    public function test_admin_can_crud_product_adjust_stock_and_reports_count_paid_orders_only(): void
    {
        $admin = $this->makeUser('admin@example.com', 'admin');
        $category = Category::query()->firstOrFail();

        // Ensure /admin renders even when existing orders exist
        $this->actingAs($admin)->get('/admin')->assertOk();

        // Admin creates a brand new product with initial variant.
        $this->actingAs($admin)->post('/admin/products', [
            'category_id' => $category->id,
            'name' => 'GS Atelier Trench Coat',
            'description' => 'Mantel katun twill anti air untuk koleksi uji coba.',
            'base_price' => 1299000,
            'status' => 'active',
            'is_featured' => true,
            'is_new' => true,
            'initial_variants' => [
                [
                    'sku' => 'GS-TRENCH-BLK-L',
                    'size' => 'L',
                    'color' => 'Black',
                    'color_hex' => '#191919',
                    'stock_on_hand' => 6,
                ],
            ],
        ])->assertRedirect();

        $product = Product::query()->where('name', 'GS Atelier Trench Coat')->firstOrFail();
        $variant = $product->variants()->firstOrFail();
        $this->assertSame('GS-TRENCH-BLK-L', $variant->sku);

        // Newly created product is immediately visible on public PDP.
        $this->get("/products/{$product->slug}")->assertOk();

        // Admin adjusts stock with reason.
        $this->actingAs($admin)->patch("/admin/products/{$product->id}/variants/{$variant->id}", [
            'stock_on_hand' => 12,
            'reason' => 'Restok gudang',
            'is_active' => true,
        ])->assertRedirect();

        $this->assertSame(12, $variant->fresh()->stock_on_hand);

        // Paid-only revenue test: create 1 paid order (500k) and 1 pending order (900k).
        $buyer = $this->makeUser('rep@example.com', 'customer');
        Order::create([
            'order_number' => 'GS-TEST-PAID-01',
            'user_id' => $buyer->id,
            'shipping_method_snapshot' => 'Manual',
            'subtotal' => 480000,
            'shipping_cost' => 20000,
            'grand_total' => 500000,
            'status' => OrderStatus::Paid->value,
            'placed_at' => now(),
            'paid_at' => now(),
        ]);
        Order::create([
            'order_number' => 'GS-TEST-PEND-02',
            'user_id' => $buyer->id,
            'shipping_method_snapshot' => 'Manual',
            'subtotal' => 880000,
            'shipping_cost' => 20000,
            'grand_total' => 900000,
            'status' => OrderStatus::PendingPayment->value,
            'placed_at' => now(),
        ]);

        $this->actingAs($admin)->get('/admin')->assertOk();

        $reportRes = $this->actingAs($admin)->get('/admin/reports');
        $reportRes->assertOk();
        $reportRes->assertInertia(fn ($page) => $page
            ->where('summary.paid_revenue', 500000)
            ->where('summary.paid_order_count', 1)
            ->where('summary.pending_unverified_total', 900000)
        );
    }

    public function test_create_admin_artisan_command_creates_admin_securely(): void
    {
        $this->artisan('godspeed:create-admin', [
            '--name' => 'Owner GodSpeed',
            '--email' => 'owner@godspeed.example',
            '--password' => 'AdminPass12345!',
        ])->assertSuccessful();

        $admin = User::query()->where('email', 'owner@godspeed.example')->firstOrFail();
        $this->assertTrue($admin->isAdmin());
    }
}
