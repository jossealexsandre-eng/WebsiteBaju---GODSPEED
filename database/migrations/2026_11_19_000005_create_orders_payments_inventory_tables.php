<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 48)->unique();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('shipping_rate_id')->nullable()->constrained('shipping_rates')->nullOnDelete();
            $table->string('shipping_method_snapshot', 160);
            $table->string('tracking_number', 120)->nullable();
            $table->bigInteger('subtotal');
            $table->bigInteger('promo_discount')->default(0);
            $table->bigInteger('coupon_discount')->default(0);
            $table->bigInteger('shipping_cost')->default(0);
            $table->bigInteger('tax_amount')->default(0);
            $table->bigInteger('grand_total');
            $table->string('currency', 3)->default('IDR');
            $table->string('discount_code', 64)->nullable();
            $table->string('status', 32)->default('pending_payment');
            $table->text('notes')->nullable();
            $table->timestamp('payment_expires_at')->nullable();
            $table->timestamp('placed_at')->useCurrent();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status', 'placed_at']);
            $table->index(['status', 'placed_at']);
            $table->index('payment_expires_at');
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('product_name_snapshot', 180);
            $table->string('sku_snapshot', 80);
            $table->string('size_snapshot', 32);
            $table->string('color_snapshot', 64);
            $table->string('image_url_snapshot', 600)->nullable();
            $table->bigInteger('unit_price');
            $table->bigInteger('unit_discount')->default(0);
            $table->unsignedInteger('quantity');
            $table->bigInteger('line_total');
            $table->foreignId('promotion_id')->nullable()->constrained('promotions')->nullOnDelete();
            $table->timestamps();

            $table->index('order_id');
        });

        Schema::create('order_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained('orders')->cascadeOnDelete();
            $table->string('label', 64)->nullable();
            $table->string('recipient_name', 120);
            $table->string('phone', 32);
            $table->string('province', 100);
            $table->string('city', 100);
            $table->string('district', 100);
            $table->string('postal_code', 16);
            $table->text('detail');
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->string('provider', 32)->default('doku');
            $table->string('invoice_number', 64)->unique();
            $table->string('request_id', 128)->unique();
            $table->string('session_id', 160)->nullable();
            $table->text('payment_url')->nullable();
            $table->bigInteger('amount');
            $table->string('currency', 3)->default('IDR');
            $table->string('status', 32)->default('pending');
            $table->string('channel', 80)->nullable();
            $table->json('raw_response_redacted')->nullable();
            $table->timestamp('expired_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'status']);
            $table->index(['status', 'expired_at']);
        });

        Schema::create('payment_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->string('provider', 32)->default('doku');
            $table->string('provider_event_key', 191)->unique();
            $table->string('request_id', 128)->nullable();
            $table->string('invoice_number', 64)->nullable()->index();
            $table->string('status', 48);
            $table->string('payload_hash', 64);
            $table->boolean('validated')->default(false);
            $table->json('payload_redacted')->nullable();
            $table->timestamp('received_at')->useCurrent();
            $table->timestamp('processed_at')->nullable();
        });

        Schema::create('stock_reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained('product_variants')->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->string('status', 24)->default('active');
            $table->timestamp('expires_at');
            $table->timestamp('consumed_at')->nullable();
            $table->timestamp('released_at')->nullable();
            $table->timestamps();

            $table->unique(['order_id', 'product_variant_id']);
            $table->index(['status', 'expires_at']);
        });

        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_variant_id')->constrained('product_variants')->restrictOnDelete();
            $table->integer('quantity_delta');
            $table->string('movement_type', 32);
            $table->string('reference_type', 64)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reason', 255);
            $table->timestamps();

            $table->index(['product_variant_id', 'created_at']);
            $table->index(['reference_type', 'reference_id']);
        });

        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained('coupons')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->bigInteger('discount_amount');
            $table->string('status', 24)->default('reserved');
            $table->timestamps();

            $table->unique(['coupon_id', 'order_id']);
            $table->index(['coupon_id', 'user_id', 'status']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE orders ADD CONSTRAINT chk_orders_grand_total_nonneg CHECK (grand_total >= 0)');
            DB::statement('ALTER TABLE order_items ADD CONSTRAINT chk_order_items_qty_pos CHECK (quantity > 0)');
            DB::statement('ALTER TABLE stock_reservations ADD CONSTRAINT chk_reservations_qty_pos CHECK (quantity > 0)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('coupon_redemptions');
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('stock_reservations');
        Schema::dropIfExists('payment_events');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_addresses');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
