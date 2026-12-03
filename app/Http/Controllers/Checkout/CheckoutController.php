<?php

namespace App\Http\Controllers\Checkout;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Address;
use App\Models\Order;
use App\Models\ShippingZone;
use App\Services\Cart\CartService;
use App\Services\Order\OrderService;
use App\Services\Payment\DokuConfigurationException;
use App\Services\Payment\PaymentGatewayInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly OrderService $orderService,
        private readonly PaymentGatewayInterface $paymentGateway,
    ) {}

    public function show(Request $request): Response|RedirectResponse
    {
        $cart = $this->cartService->serializeCart($request);
        if ($cart['items'] === []) {
            return redirect()->route('cart.index')->with('warning', 'Keranjang belanja Anda masih kosong.');
        }

        $addresses = Address::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        $shippingZones = ShippingZone::query()
            ->where('is_active', true)
            ->with(['rates' => fn ($q) => $q->where('is_active', true)->orderBy('amount')])
            ->get();

        return Inertia::render('checkout/index', [
            'cartData' => $cart,
            'addresses' => $addresses,
            'shippingZones' => $shippingZones,
            'dokuConfigured' => $this->paymentGateway->isConfigured(),
            'dokuEnv' => $this->paymentGateway->environment(),
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shipping_rate_id' => ['nullable', 'integer', 'exists:shipping_rates,id'],
            'coupon_code' => ['nullable', 'string', 'max:64'],
        ]);

        $shippingAmount = 0;
        if (! empty($validated['shipping_rate_id'])) {
            $rate = \App\Models\ShippingRate::query()->where('id', $validated['shipping_rate_id'])->where('is_active', true)->first();
            $shippingAmount = (int) ($rate?->amount ?? 0);
        }

        $totals = $this->cartService->serializeCart(
            $request,
            $shippingAmount,
            $validated['coupon_code'] ?? null,
        );

        return response()->json([
            'subtotal' => $totals['subtotal'],
            'promo_discount' => $totals['promo_discount'],
            'coupon_discount' => $totals['coupon_discount'],
            'shipping_cost' => $totals['shipping_cost'],
            'grand_total' => $totals['grand_total'],
            'coupon_code' => $totals['coupon_code'],
            'coupon_error' => $totals['coupon_error'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'address_id' => ['nullable', 'integer'],
            'label' => ['nullable', 'string', 'max:64'],
            'recipient_name' => ['required_without:address_id', 'nullable', 'string', 'max:120'],
            'phone' => ['required_without:address_id', 'nullable', 'string', 'max:32'],
            'province' => ['required_without:address_id', 'nullable', 'string', 'max:100'],
            'city' => ['required_without:address_id', 'nullable', 'string', 'max:100'],
            'district' => ['required_without:address_id', 'nullable', 'string', 'max:100'],
            'postal_code' => ['required_without:address_id', 'nullable', 'string', 'max:16'],
            'detail' => ['required_without:address_id', 'nullable', 'string', 'max:500'],
            'save_address' => ['boolean'],
            'shipping_rate_id' => ['required', 'integer', 'exists:shipping_rates,id'],
            'coupon_code' => ['nullable', 'string', 'max:64'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'recipient_name.required_without' => 'Nama penerima wajib diisi.',
            'phone.required_without' => 'Nomor telepon wajib diisi.',
            'province.required_without' => 'Provinsi wajib diisi.',
            'city.required_without' => 'Kota atau kabupaten wajib diisi.',
            'district.required_without' => 'Kecamatan wajib diisi.',
            'postal_code.required_without' => 'Kode pos wajib diisi.',
            'detail.required_without' => 'Detail alamat lengkap wajib diisi.',
            'shipping_rate_id.required' => 'Pilih metode pengiriman terlebih dahulu.',
        ]);

        if (! empty($validated['address_id'])) {
            $saved = Address::query()
                ->where('id', $validated['address_id'])
                ->where('user_id', $request->user()->id)
                ->firstOrFail();

            $addressPayload = [
                'label' => $saved->label,
                'recipient_name' => $saved->recipient_name,
                'phone' => $saved->phone,
                'province' => $saved->province,
                'city' => $saved->city,
                'district' => $saved->district,
                'postal_code' => $saved->postal_code,
                'detail' => $saved->detail,
            ];
            $saveAddress = false;
        } else {
            $addressPayload = [
                'label' => $validated['label'] ?? 'Utama',
                'recipient_name' => (string) $validated['recipient_name'],
                'phone' => (string) $validated['phone'],
                'province' => (string) $validated['province'],
                'city' => (string) $validated['city'],
                'district' => (string) $validated['district'],
                'postal_code' => (string) $validated['postal_code'],
                'detail' => (string) $validated['detail'],
            ];
            $saveAddress = (bool) ($validated['save_address'] ?? false);
        }

        $order = $this->orderService->createOrderFromCart(
            $request->user(),
            $addressPayload,
            (int) $validated['shipping_rate_id'],
            $validated['coupon_code'] ?? null,
            $validated['notes'] ?? null,
            $saveAddress,
        );

        return redirect()->route('checkout.pay', ['order' => $order->order_number]);
    }

    public function pay(Request $request, Order $order): Response|RedirectResponse|SymfonyResponse
    {
        Gate::authorize('pay', $order);

        if ($order->status !== OrderStatus::PendingPayment->value) {
            return redirect()->route('account.orders.show', $order->order_number);
        }

        if ($order->payment_expires_at && $order->payment_expires_at->isPast()) {
            $this->orderService->expireOrder($order);

            return redirect()->route('account.orders.show', $order->order_number)
                ->with('warning', 'Batas waktu pembayaran untuk pesanan ini telah berakhir dan stok telah dilepaskan.');
        }

        $order->load(['items', 'address', 'latestPayment']);

        if ($request->isMethod('post')) {
            try {
                $payment = $this->paymentGateway->createCheckoutPayment($order);

                if ($payment->payment_url) {
                    return Inertia::location($payment->payment_url);
                }
            } catch (DokuConfigurationException $e) {
                return back()->with('error', $e->getMessage());
            } catch (\Throwable $e) {
                return back()->with('error', $e->getMessage());
            }
        }

        return Inertia::render('checkout/pay', [
            'order' => $order,
            'dokuConfigured' => $this->paymentGateway->isConfigured(),
            'dokuEnv' => $this->paymentGateway->environment(),
            'paymentUrl' => $order->latestPayment?->payment_url,
        ]);
    }

    /**
     * Browser return page after DOKU Checkout. Never marks an order paid from URL query params.
     */
    public function paymentReturn(Request $request): Response
    {
        $orderNumber = (string) $request->query('order', '');
        $order = null;

        if ($orderNumber !== '' && $request->user()) {
            $order = Order::query()
                ->where('order_number', $orderNumber)
                ->where('user_id', $request->user()->id)
                ->with(['items', 'address', 'latestPayment'])
                ->first();
        }

        return Inertia::render('checkout/return', [
            'order' => $order,
            'orderNumber' => $orderNumber,
            'dokuEnv' => $this->paymentGateway->environment(),
        ]);
    }
}
