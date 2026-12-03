<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariant;
use App\Models\ShippingRate;
use App\Models\ShippingZone;
use App\Models\SiteSection;
use App\Models\User;
use App\Services\Payment\DokuCheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class OperationsController extends Controller
{
    public function __construct(private readonly DokuCheckoutService $doku) {}

    public function customers(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));

        $customers = User::query()
            ->where('role', 'customer')
            ->select(['id', 'name', 'email', 'phone', 'status', 'created_at'])
            ->withCount('orders')
            ->when($search !== '', function ($q) use ($search) {
                $term = '%'.mb_strtolower($search).'%';
                $q->where(function ($inner) use ($term) {
                    $inner->whereRaw('LOWER(name) LIKE ?', [$term])
                        ->orWhereRaw('LOWER(email) LIKE ?', [$term]);
                });
            })
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('admin/customers/index', [
            'customers' => $customers,
            'filters' => ['q' => $search],
        ]);
    }

    public function toggleCustomerStatus(Request $request, User $user): RedirectResponse
    {
        abort_unless($user->role === 'customer', 403);

        $old = $user->status;
        $user->status = $user->status === 'active' ? 'suspended' : 'active';
        $user->save();

        AuditLog::record($request->user()->id, 'customer.status_toggled', User::class, $user->id, ['status' => $old], ['status' => $user->status]);

        return back()->with('success', "Status akun {$user->email} diubah menjadi {$user->status}.");
    }

    public function shipping(): Response
    {
        return Inertia::render('admin/shipping/index', [
            'zones' => ShippingZone::query()->with('rates')->orderBy('id')->get(),
        ]);
    }

    public function storeZone(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'regions' => ['required', 'string'],
            'is_active' => ['boolean'],
        ]);

        $regions = collect(explode(',', $validated['regions']))
            ->map(fn ($r) => trim($r))
            ->filter()
            ->values()
            ->all();

        ShippingZone::create([
            'name' => $validated['name'],
            'regions_json' => $regions,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Zona pengiriman ditambahkan.');
    }

    public function storeRate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'shipping_zone_id' => ['required', 'integer', 'exists:shipping_zones,id'],
            'name' => ['required', 'string', 'max:120'],
            'amount' => ['required', 'integer', 'min:0'],
            'estimated_days_min' => ['required', 'integer', 'min:1', 'max:30'],
            'estimated_days_max' => ['required', 'integer', 'gte:estimated_days_min', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        ShippingRate::create([
            ...$validated,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Tarif pengiriman ditambahkan.');
    }

    public function updateRate(Request $request, ShippingRate $rate): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'amount' => ['required', 'integer', 'min:0'],
            'estimated_days_min' => ['required', 'integer', 'min:1', 'max:30'],
            'estimated_days_max' => ['required', 'integer', 'gte:estimated_days_min', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        $rate->update($validated);

        return back()->with('success', 'Tarif pengiriman diperbarui.');
    }

    public function destroyRate(ShippingRate $rate): RedirectResponse
    {
        $rate->delete();

        return back()->with('success', 'Tarif dihapus.');
    }

    public function content(): Response
    {
        return Inertia::render('admin/content/index', [
            'sections' => SiteSection::query()->orderBy('sort_order')->get(),
        ]);
    }

    public function updateSection(Request $request, SiteSection $section): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:600'],
            'image_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'cta_label' => ['nullable', 'string', 'max:80'],
            'cta_url' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
        ]);

        $imageUrl = $validated['image_url'] ?? $section->image_url;
        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('banners', 'public');
            $imageUrl = Storage::url($path);
        }

        $section->update([
            'title' => $validated['title'],
            'subtitle' => $validated['subtitle'] ?? null,
            'body' => $validated['body'] ?? null,
            'image_url' => $imageUrl,
            'cta_label' => $validated['cta_label'] ?? null,
            'cta_url' => $validated['cta_url'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        AuditLog::record($request->user()->id, 'content.updated', SiteSection::class, $section->id, null, ['key' => $section->key]);

        return back()->with('success', "Konten {$section->key} diperbarui.");
    }

    public function reports(Request $request): Response
    {
        $from = $request->query('from', now()->subDays(30)->toDateString());
        $to = $request->query('to', now()->toDateString());
        $revenueStatuses = OrderStatus::revenueStatuses();

        $paidOrdersQuery = Order::query()
            ->whereIn('status', $revenueStatuses)
            ->whereBetween(DB::raw('DATE(COALESCE(paid_at, placed_at))'), [$from, $to]);

        $paidRevenue = (int) (clone $paidOrdersQuery)->sum('grand_total');
        $paidOrderCount = (clone $paidOrdersQuery)->count();
        $averageOrderValue = $paidOrderCount > 0 ? (int) round($paidRevenue / $paidOrderCount) : 0;

        $pendingRevenue = (int) Order::query()
            ->where('status', OrderStatus::PendingPayment->value)
            ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to])
            ->sum('grand_total');

        $dailySales = (clone $paidOrdersQuery)
            ->selectRaw('DATE(COALESCE(paid_at, placed_at)) as sale_date, COUNT(*) as order_count, SUM(grand_total) as revenue')
            ->groupBy('sale_date')
            ->orderBy('sale_date')
            ->toBase()
            ->get();

        $topItems = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->whereIn('orders.status', $revenueStatuses)
            ->whereBetween(DB::raw('DATE(COALESCE(orders.paid_at, orders.placed_at))'), [$from, $to])
            ->selectRaw('order_items.product_name_snapshot as name, order_items.sku_snapshot as sku, SUM(order_items.quantity) as total_qty, SUM(order_items.line_total) as total_sales')
            ->groupBy('order_items.product_name_snapshot', 'order_items.sku_snapshot')
            ->orderByDesc('total_qty')
            ->limit(10)
            ->get();

        $lowStock = ProductVariant::query()
            ->with('product:id,name')
            ->where('is_active', true)
            ->whereRaw('(stock_on_hand - stock_reserved) <= 5')
            ->orderByRaw('(stock_on_hand - stock_reserved) asc')
            ->limit(20)
            ->get()
            ->map(fn (ProductVariant $v) => [
                'id' => $v->id,
                'sku' => $v->sku,
                'product_id' => $v->product_id,
                'product_name' => $v->product?->name ?? 'Produk',
                'size' => $v->size,
                'color' => $v->color,
                'stock_on_hand' => $v->stock_on_hand,
                'stock_reserved' => $v->stock_reserved,
                'available_stock' => $v->available_stock,
            ]);

        return Inertia::render('admin/reports/index', [
            'filters' => ['from' => $from, 'to' => $to],
            'summary' => [
                'paid_revenue' => $paidRevenue,
                'paid_order_count' => $paidOrderCount,
                'average_order_value' => $averageOrderValue,
                'pending_unverified_total' => $pendingRevenue,
            ],
            'dailySales' => $dailySales,
            'topItems' => $topItems,
            'lowStock' => $lowStock,
        ]);
    }

    public function settings(): Response
    {
        $recentAudits = AuditLog::query()
            ->with('actor:id,name,email')
            ->latest('created_at')
            ->limit(20)
            ->get();

        return Inertia::render('admin/settings/index', [
            'environment' => [
                'app_env' => config('app.env'),
                'app_timezone' => config('app.timezone'),
                'store_mode' => config('services.godspeed.store_mode'),
                'reservation_ttl_minutes' => config('services.godspeed.reservation_ttl_minutes'),
                'doku_env' => $this->doku->environment(),
                'doku_configured' => $this->doku->isConfigured(),
                'doku_notification_url' => config('services.doku.notification_url') ?: 'Belum dikonfigurasi (butuh HTTPS publik)',
                'mail_mailer' => config('mail.default'),
                'db_connection' => config('database.default'),
                'db_database' => config('database.connections.'.config('database.default').'.database')
                    ?: ltrim((string) parse_url((string) config('database.connections.'.config('database.default').'.url'), PHP_URL_PATH), '/'),
            ],
            'recentAudits' => $recentAudits,
        ]);
    }
}
