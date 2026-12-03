<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Order\OrderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orderService) {}

    public function index(Request $request): Response
    {
        $orders = Order::query()
            ->where('user_id', $request->user()->id)
            ->with(['items', 'latestPayment'])
            ->latest('placed_at')
            ->paginate(10);

        return Inertia::render('account/orders', [
            'orders' => $orders,
        ]);
    }

    public function show(Order $order): Response
    {
        Gate::authorize('view', $order);

        $order->load(['items', 'address', 'payments' => fn ($q) => $q->latest()]);

        return Inertia::render('account/order-detail', [
            'order' => $order,
        ]);
    }

    public function cancel(Order $order): RedirectResponse
    {
        Gate::authorize('pay', $order);

        $this->orderService->cancelPendingOrder($order);

        return back()->with('success', 'Pesanan berhasil dibatalkan dan reservasi stok dilepaskan.');
    }
}
