<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\GodSpeedDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class StorefrontAndCartTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(GodSpeedDemoSeeder::class);
    }

    public function test_guest_can_browse_storefront_catalog_filters_pdp_and_sitemap(): void
    {
        $this->get('/')->assertOk();
        $this->get('/shop')->assertOk();
        $this->get('/shop?category=tops&sort=price_asc')->assertOk();
        $this->get('/categories/outerwear')->assertOk();
        $this->get('/collections/new-season')->assertOk();
        $this->get('/search?q=Cargo')->assertOk();
        $this->get('/products/gs-essential-box-tee')->assertOk();
        $this->get('/about')->assertOk();
        $this->get('/shipping')->assertOk();
        $this->get('/privacy')->assertOk();
        $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml');

        $this->assertSame(18, Product::query()->count());
    }

    public function test_sold_out_variant_cannot_be_added_to_cart(): void
    {
        $variant = ProductVariant::query()->firstOrFail();
        $variant->update(['stock_on_hand' => 0, 'stock_reserved' => 0]);

        $response = $this->post('/cart/items', [
            'variant_id' => $variant->id,
            'quantity' => 1,
        ]);

        $response->assertSessionHasErrors('variant_id');
    }

    public function test_guest_cart_persists_and_checkout_redirects_to_register_and_merges_cart_as_customer(): void
    {
        $variant = ProductVariant::query()->where('stock_on_hand', '>=', 5)->firstOrFail();

        // Guest adds 2 items to cart.
        $this->post('/cart/items', [
            'variant_id' => $variant->id,
            'quantity' => 2,
        ])->assertRedirect();

        // Guest clicking checkout is redirected to /register?intent=checkout (not straight to checkout/payment).
        $checkoutRedirect = $this->get('/checkout');
        $checkoutRedirect->assertRedirect(route('register', ['intent' => 'checkout']));

        // Guest registers even if maliciously attempting role=admin.
        $registerResponse = $this->post('/register', [
            'name' => 'Raka Pratama',
            'email' => 'raka@example.com',
            'password' => 'PasswordKuat123!',
            'password_confirmation' => 'PasswordKuat123!',
            'role' => 'admin',
        ]);

        $registerResponse->assertRedirect(url('/checkout'));

        $user = User::query()->where('email', 'raka@example.com')->firstOrFail();
        $this->assertSame('customer', $user->role);

        // Cart items were preserved and merged into authenticated customer cart.
        $cart = Cart::query()->where('user_id', $user->id)->with('items')->firstOrFail();
        $this->assertCount(1, $cart->items);
        $this->assertSame($variant->id, $cart->items->first()->product_variant_id);
        $this->assertSame(2, $cart->items->first()->quantity);
    }

    public function test_existing_customer_login_merges_guest_cart_respecting_available_stock(): void
    {
        $variant = ProductVariant::query()->firstOrFail();
        $variant->update(['stock_on_hand' => 3, 'stock_reserved' => 0]);

        $existingUser = new User;
        $existingUser->name = 'Dina Kartika';
        $existingUser->email = 'dina@example.com';
        $existingUser->password = Hash::make('Rahasia123!');
        $existingUser->role = 'customer';
        $existingUser->status = 'active';
        $existingUser->save();

        // Existing customer already has 2 units in DB cart.
        $userCart = Cart::create(['user_id' => $existingUser->id]);
        $userCart->items()->create(['product_variant_id' => $variant->id, 'quantity' => 2]);

        // Guest adds 2 more units of same variant, then hits checkout -> login.
        $this->post('/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])->assertRedirect();
        $this->get('/checkout')->assertRedirect(route('register', ['intent' => 'checkout']));

        $this->post('/login', [
            'email' => 'dina@example.com',
            'password' => 'Rahasia123!',
        ])->assertRedirect(url('/checkout'));

        // Combined 2 + 2 = 4 must be capped at available stock 3.
        $mergedItem = $userCart->fresh('items')->items->first();
        $this->assertSame(3, $mergedItem->quantity);
    }
}
