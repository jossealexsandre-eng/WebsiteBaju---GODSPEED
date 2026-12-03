<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $revenueStatuses = OrderStatus::revenueStatuses();

        $paidRevenue = (int) Order::query()
            ->whereIn('status', $revenueStatuses)
            ->sum('grand_total');

        $paidOrdersCount = Order::query()
            ->whereIn('status', $revenueStatuses)
            ->count();

        $pendingOrdersCount = Order::query()
            ->where('status', OrderStatus::PendingPayment->value)
            ->count();

        $needsReviewCount = Order::query()
            ->where('status', OrderStatus::NeedsReview->value)
            ->count();

        $activeProductsCount = Product::query()->where('status', 'active')->count();
        $customersCount = User::query()->where('role', 'customer')->count();
        $livePromotionsCount = Promotion::query()->live()->count();

        $lowStockVariants = ProductVariant::query()
            ->with('product:id,name,slug')
            ->where('is_active', true)
            ->whereRaw('(stock_on_hand - stock_reserved) <= 3')
            ->orderByRaw('(stock_on_hand - stock_reserved) asc')
            ->limit(10)
            ->get()
            ->map(fn (ProductVariant $v) => [
                'id' => $v->id,
                'sku' => $v->sku,
                'product_id' => $v->product_id,
                'product_name' => $v->product?->name ?? 'Produk diarsipkan',
                'size' => $v->size,
                'color' => $v->color,
                'stock_on_hand' => $v->stock_on_hand,
                'stock_reserved' => $v->stock_reserved,
                'available_stock' => $v->available_stock,
            ]);

        $recentOrders = Order::query()
            ->with(['user:id,name,email', 'latestPayment'])
            ->latest('placed_at')
            ->limit(10)
            ->get();

        return Inertia::render('admin/dashboard', [
            'metrics' => [
                'paid_revenue' => $paidRevenue,
                'paid_orders' => $paidOrdersCount,
                'pending_orders' => $pendingOrdersCount,
                'needs_review_orders' => $needsReviewCount,
                'active_products' => $activeProductsCount,
                'total_customers' => $customersCount,
                'live_promotions' => $livePromotionsCount,
            ],
            'lowStockVariants' => $lowStockVariants,
            'recentOrders' => $recentOrders,
        ]);
    }
}
