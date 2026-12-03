<?php

use App\Http\Controllers\Account\AccountController;
use App\Http\Controllers\Account\AddressController;
use App\Http\Controllers\Account\OrderController as AccountOrderController;
use App\Http\Controllers\Account\WishlistController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\OperationsController as AdminOperationsController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Admin\PromotionController as AdminPromotionController;
use App\Http\Controllers\Admin\TaxonomyController as AdminTaxonomyController;
use App\Http\Controllers\Checkout\CheckoutController;
use App\Http\Controllers\Storefront\CartController;
use App\Http\Controllers\Storefront\CatalogController;
use App\Http\Controllers\Storefront\HomeController;
use App\Http\Controllers\Storefront\PageController;
use App\Http\Controllers\Storefront\ProductController;
use App\Http\Controllers\Webhook\DokuWebhookController;
use Illuminate\Support\Facades\Route;

// Public editorial storefront
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/shop', [CatalogController::class, 'shop'])->name('shop.index');
Route::get('/collections/{slug}', [CatalogController::class, 'collection'])->name('collections.show');
Route::get('/categories/{slug}', [CatalogController::class, 'category'])->name('categories.show');
Route::get('/products/{slug}', [ProductController::class, 'show'])->name('products.show');
Route::get('/search', [CatalogController::class, 'search'])->middleware('throttle:60,1')->name('search');

// Informational and merchant policy pages
Route::get('/about', fn () => app(PageController::class)->show('about'))->name('pages.about');
Route::get('/shipping', fn () => app(PageController::class)->show('shipping'))->name('pages.shipping');
Route::get('/returns', fn () => app(PageController::class)->show('returns'))->name('pages.returns');
Route::get('/contact', fn () => app(PageController::class)->show('contact'))->name('pages.contact');
Route::get('/privacy', fn () => app(PageController::class)->show('privacy'))->name('pages.privacy');
Route::get('/terms', fn () => app(PageController::class)->show('terms'))->name('pages.terms');

Route::get('/sitemap.xml', function () {
    $urls = collect([
        url('/'),
        url('/shop'),
        url('/about'),
        url('/shipping'),
        url('/returns'),
        url('/contact'),
    ]);

    foreach (\App\Models\Category::query()->where('is_active', true)->pluck('slug') as $slug) {
        $urls->push(url("/categories/{$slug}"));
    }
    foreach (\App\Models\Collection::query()->where('is_active', true)->pluck('slug') as $slug) {
        $urls->push(url("/collections/{$slug}"));
    }
    foreach (\App\Models\Product::query()->active()->pluck('slug') as $slug) {
        $urls->push(url("/products/{$slug}"));
    }

    $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($urls as $loc) {
        $xml .= '<url><loc>'.e($loc).'</loc></url>';
    }
    $xml .= '</urlset>';

    return response($xml, 200, ['Content-Type' => 'application/xml']);
})->name('sitemap');

// Cart accessible for both guests and authenticated customers
Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
Route::post('/cart/items', [CartController::class, 'storeItem'])->middleware('throttle:60,1')->name('cart.items.store');
Route::patch('/cart/items/{cartItemId}', [CartController::class, 'updateItem'])->name('cart.items.update');
Route::delete('/cart/items/{cartItemId}', [CartController::class, 'destroyItem'])->name('cart.items.destroy');
Route::delete('/cart', [CartController::class, 'clear'])->name('cart.clear');

// Payment return page (status is always verified from DB, never URL params)
Route::get('/payment/return', [CheckoutController::class, 'paymentReturn'])->name('payment.return');

// Public server-to-server DOKU Checkout webhook (CSRF exempt in bootstrap/app.php, HMAC verified in service)
Route::post('/webhooks/doku', [DokuWebhookController::class, 'handle'])
    ->middleware('throttle:120,1')
    ->name('webhooks.doku');

// Authenticated customer checkout (guest redirected to /register?intent=checkout via customer middleware)
Route::middleware(['customer'])->group(function () {
    Route::get('/checkout', [CheckoutController::class, 'show'])->name('checkout.show');
    Route::post('/checkout/preview', [CheckoutController::class, 'preview'])->middleware('throttle:30,1')->name('checkout.preview');
    Route::post('/checkout', [CheckoutController::class, 'store'])->middleware('throttle:15,1')->name('checkout.store');
    Route::match(['get', 'post'], '/checkout/pay/{order:order_number}', [CheckoutController::class, 'pay'])
        ->middleware('throttle:20,1')
        ->name('checkout.pay');
});

// Authenticated customer account
Route::middleware(['auth'])->prefix('account')->name('account.')->group(function () {
    Route::get('/', [AccountController::class, 'index'])->name('index');
    Route::patch('/profile', [AccountController::class, 'updateProfile'])->name('profile.update');
    Route::patch('/password', [AccountController::class, 'updatePassword'])->name('password.update');

    Route::get('/addresses', [AddressController::class, 'index'])->name('addresses.index');
    Route::post('/addresses', [AddressController::class, 'store'])->name('addresses.store');
    Route::patch('/addresses/{address}', [AddressController::class, 'update'])->name('addresses.update');
    Route::delete('/addresses/{address}', [AddressController::class, 'destroy'])->name('addresses.destroy');

    Route::get('/orders', [AccountOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order:order_number}', [AccountOrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order:order_number}/cancel', [AccountOrderController::class, 'cancel'])->name('orders.cancel');

    Route::get('/wishlist', [WishlistController::class, 'index'])->name('wishlist.index');
    Route::post('/wishlist/toggle', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
});

// Redirect starter /dashboard cleanly to role-appropriate hub
Route::middleware(['auth'])->get('/dashboard', function () {
    return auth()->user()?->isAdmin()
        ? redirect()->route('admin.dashboard')
        : redirect()->route('account.index');
})->name('dashboard');

// Protected Admin Backoffice
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

    Route::get('/products', [AdminProductController::class, 'index'])->name('products.index');
    Route::get('/products/create', [AdminProductController::class, 'create'])->name('products.create');
    Route::post('/products', [AdminProductController::class, 'store'])->name('products.store');
    Route::get('/products/{product}/edit', [AdminProductController::class, 'edit'])->name('products.edit');
    Route::patch('/products/{product}', [AdminProductController::class, 'update'])->name('products.update');
    Route::delete('/products/{product}', [AdminProductController::class, 'destroy'])->name('products.destroy');

    Route::post('/products/{product}/images', [AdminProductController::class, 'storeImage'])->name('products.images.store');
    Route::patch('/products/{product}/images/{image}/primary', [AdminProductController::class, 'setPrimaryImage'])->name('products.images.primary');
    Route::delete('/products/{product}/images/{image}', [AdminProductController::class, 'destroyImage'])->name('products.images.destroy');

    Route::post('/products/{product}/variants', [AdminProductController::class, 'storeVariant'])->name('products.variants.store');
    Route::patch('/products/{product}/variants/{variant}', [AdminProductController::class, 'adjustVariantStock'])->name('products.variants.update');
    Route::delete('/products/{product}/variants/{variant}', [AdminProductController::class, 'destroyVariant'])->name('products.variants.destroy');

    Route::get('/categories', [AdminTaxonomyController::class, 'categories'])->name('categories.index');
    Route::post('/categories', [AdminTaxonomyController::class, 'storeCategory'])->name('categories.store');
    Route::patch('/categories/{category}', [AdminTaxonomyController::class, 'updateCategory'])->name('categories.update');
    Route::delete('/categories/{category}', [AdminTaxonomyController::class, 'destroyCategory'])->name('categories.destroy');

    Route::get('/collections', [AdminTaxonomyController::class, 'collections'])->name('collections.index');
    Route::post('/collections', [AdminTaxonomyController::class, 'storeCollection'])->name('collections.store');
    Route::patch('/collections/{collection}', [AdminTaxonomyController::class, 'updateCollection'])->name('collections.update');
    Route::delete('/collections/{collection}', [AdminTaxonomyController::class, 'destroyCollection'])->name('collections.destroy');

    Route::get('/promotions', [AdminPromotionController::class, 'promotions'])->name('promotions.index');
    Route::post('/promotions', [AdminPromotionController::class, 'storePromotion'])->name('promotions.store');
    Route::patch('/promotions/{promotion}', [AdminPromotionController::class, 'updatePromotion'])->name('promotions.update');
    Route::delete('/promotions/{promotion}', [AdminPromotionController::class, 'destroyPromotion'])->name('promotions.destroy');

    Route::get('/coupons', [AdminPromotionController::class, 'coupons'])->name('coupons.index');
    Route::post('/coupons', [AdminPromotionController::class, 'storeCoupon'])->name('coupons.store');
    Route::patch('/coupons/{coupon}', [AdminPromotionController::class, 'updateCoupon'])->name('coupons.update');
    Route::delete('/coupons/{coupon}', [AdminPromotionController::class, 'destroyCoupon'])->name('coupons.destroy');

    Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order:order_number}', [AdminOrderController::class, 'show'])->name('orders.show');
    Route::patch('/orders/{order:order_number}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.status');
    Route::patch('/orders/{order:order_number}/tracking', [AdminOrderController::class, 'updateTracking'])->name('orders.tracking');
    Route::post('/orders/{order:order_number}/check-status', [AdminOrderController::class, 'checkDokuStatus'])->name('orders.check-status');

    Route::get('/customers', [AdminOperationsController::class, 'customers'])->name('customers.index');
    Route::patch('/customers/{user}/toggle-status', [AdminOperationsController::class, 'toggleCustomerStatus'])->name('customers.toggle-status');

    Route::get('/shipping', [AdminOperationsController::class, 'shipping'])->name('shipping.index');
    Route::post('/shipping/zones', [AdminOperationsController::class, 'storeZone'])->name('shipping.zones.store');
    Route::post('/shipping/rates', [AdminOperationsController::class, 'storeRate'])->name('shipping.rates.store');
    Route::patch('/shipping/rates/{rate}', [AdminOperationsController::class, 'updateRate'])->name('shipping.rates.update');
    Route::delete('/shipping/rates/{rate}', [AdminOperationsController::class, 'destroyRate'])->name('shipping.rates.destroy');

    Route::get('/content', [AdminOperationsController::class, 'content'])->name('content.index');
    Route::post('/content/{section}', [AdminOperationsController::class, 'updateSection'])->name('content.update');

    Route::get('/reports', [AdminOperationsController::class, 'reports'])->name('reports.index');
    Route::get('/settings', [AdminOperationsController::class, 'settings'])->name('settings.index');
});

require __DIR__.'/auth.php';
