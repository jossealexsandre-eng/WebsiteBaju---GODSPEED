<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Order;
use App\Services\Order\OrderService;
use App\Services\Payment\DokuCheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
        private readonly DokuCheckoutService $doku,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = trim((string) $request->query('status', ''));

        $orders = Order::query()
            ->with(['user:id,name,email', 'latestPayment'])
            ->when($search !== '', function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"))
                    ->orWhereHas('payments', fn ($p) => $p->where('invoice_number', 'like', "%{$search}%"));
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('placed_at')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/orders/index', [
            'orders' => $orders,
            'filters' => ['q' => $search, 'status' => $status],
            'statusOptions' => collect(OrderStatus::cases())->map(fn ($s) => [
                'value' => $s->value,
                'label' => $s->label(),
            ])->all(),
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load([
            'user:id,name,email,phone',
            'items',
            'address',
            'payments.events',
            'reservations.variant:id,sku,size,color',
        ]);

        return Inertia::render('admin/orders/show', [
            'order' => $order,
            'allowedTransitions' => collect(OrderStatus::fulfillmentTransitions($order->status))
                ->map(fn ($v) => [
                    'value' => $v,
                    'label' => OrderStatus::tryFrom($v)?->label() ?? $v,
                ])->values()->all(),
            'dokuConfigured' => $this->doku->isConfigured(),
        ]);
    }

    public function updateStatus(Request $request, Order $order): RedirectResponse
    {
        $allowed = OrderStatus::fulfillmentTransitions($order->status);

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:'.implode(',', $allowed ?: ['__none__'])],
            'tracking_number' => ['nullable', 'string', 'max:120'],
        ], [
            'status.in' => 'Perubahan status tidak diizinkan dari status pesanan saat ini.',
        ]);

        $oldStatus = $order->status;
        $newStatus = $validated['status'];

        if ($oldStatus === OrderStatus::PendingPayment->value && $newStatus === OrderStatus::Cancelled->value) {
            $this->orderService->cancelPendingOrder($order);
        } elseif ($oldStatus === OrderStatus::PendingPayment->value && $newStatus === OrderStatus::Expired->value) {
            $this->orderService->expireOrder($order);
        } else {
            $order->update([
                'status' => $newStatus,
                'tracking_number' => $validated['tracking_number'] ?? $order->tracking_number,
            ]);
        }

        AuditLog::record($request->user()->id, 'order.status_updated', Order::class, $order->id, ['status' => $oldStatus], [
            'status' => $newStatus,
            'tracking_number' => $validated['tracking_number'] ?? $order->tracking_number,
        ]);

        return back()->with('success', 'Status pesanan berhasil diperbarui.');
    }

    public function updateTracking(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'tracking_number' => ['nullable', 'string', 'max:120'],
        ]);

        $old = $order->tracking_number;
        $order->update(['tracking_number' => $validated['tracking_number']]);

        AuditLog::record($request->user()->id, 'order.tracking_updated', Order::class, $order->id, ['tracking_number' => $old], ['tracking_number' => $validated['tracking_number']]);

        return back()->with('success', 'Nomor resi diperbarui.');
    }

    public function checkDokuStatus(Order $order): RedirectResponse
    {
        $payment = $order->latestPayment;
        if (! $payment) {
            return back()->with('warning', 'Pesanan ini belum memiliki sesi pembayaran DOKU.');
        }

        if (! $this->doku->isConfigured()) {
            return back()->with('error', 'Kredensial DOKU belum dikonfigurasi pada server.');
        }

        try {
            $res = $this->doku->fetchOrderStatus($payment);
            $this->doku->applyVerifiedTransactionStatus($payment, $res['status'], $res['channel']);

            return back()->with('success', "Status terbaru dari DOKU: {$res['status']}.");
        } catch (\Throwable $e) {
            return back()->with('error', 'Gagal memeriksa status DOKU: '.$e->getMessage());
        }
    }
}
