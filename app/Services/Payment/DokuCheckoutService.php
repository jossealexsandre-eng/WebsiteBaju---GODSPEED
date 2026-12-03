<?php

namespace App\Services\Payment;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\CouponRedemption;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentEvent;
use App\Models\Promotion;
use App\Services\Inventory\InventoryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class DokuCheckoutService implements PaymentGatewayInterface
{
    private const CHECKOUT_PATH = '/checkout/v1/payment';

    public function __construct(private readonly InventoryService $inventoryService) {}

    public function environment(): string
    {
        return (string) config('services.doku.env', 'sandbox');
    }

    public function isConfigured(): bool
    {
        $clientId = trim((string) config('services.doku.client_id', ''));
        $secretKey = trim((string) config('services.doku.secret_key', ''));

        return $clientId !== ''
            && $secretKey !== ''
            && ! str_starts_with($clientId, '<')
            && ! str_starts_with($secretKey, '<');
    }

    private function baseUrl(): string
    {
        return $this->environment() === 'production'
            ? (string) config('services.doku.production_base_url', 'https://api.doku.com')
            : (string) config('services.doku.sandbox_base_url', 'https://api-sandbox.doku.com');
    }

    public function createCheckoutPayment(Order $order): Payment
    {
        // Reuse an active pending payment with a valid URL to avoid duplicate checkout sessions.
        $existingPending = $order->payments()
            ->where('status', PaymentStatus::Pending->value)
            ->whereNotNull('payment_url')
            ->where(fn ($q) => $q->whereNull('expired_at')->orWhere('expired_at', '>', now()))
            ->latest()
            ->first();

        if ($existingPending) {
            return $existingPending;
        }

        if (! $this->isConfigured()) {
            throw new DokuConfigurationException(
                'Kredensial DOKU Checkout Sandbox (DOKU_CLIENT_ID dan DOKU_SECRET_KEY) belum dikonfigurasi di file .env server.',
            );
        }

        $clientId = (string) config('services.doku.client_id');
        $secretKey = (string) config('services.doku.secret_key');
        $dueMinutes = max(15, (int) config('services.doku.payment_due_minutes', 60));

        $order->loadMissing(['user', 'items', 'address']);

        $attemptCount = $order->payments()->count() + 1;
        $invoiceNumber = $attemptCount === 1
            ? $order->order_number
            : $order->order_number.'-R'.$attemptCount;

        $requestId = (string) Str::uuid();
        $timestamp = now()->utc()->format('Y-m-d\TH:i:s\Z');

        $payload = [
            'order' => [
                'amount' => (int) $order->grand_total,
                'invoice_number' => $invoiceNumber,
                'currency' => 'IDR',
                'callback_url' => route('payment.return', ['order' => $order->order_number]),
                'auto_redirect' => false,
                'disable_retry_payment' => false,
            ],
            'payment' => [
                'payment_due_date' => $dueMinutes,
            ],
            'customer' => [
                'id' => 'CUST-'.$order->user_id,
                'name' => $order->address?->recipient_name ?? $order->user?->name ?? 'GodSpeed Customer',
                'email' => $order->user?->email,
                'phone' => $order->address?->phone,
                'country' => 'ID',
            ],
        ];

        $rawBody = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $digest = DokuSignature::digest($rawBody);
        $signature = DokuSignature::signPost(
            $clientId,
            $requestId,
            $timestamp,
            self::CHECKOUT_PATH,
            $digest,
            $secretKey,
        );

        $response = Http::timeout(15)
            ->retry(1, 300, throw: false)
            ->withHeaders([
                'Client-Id' => $clientId,
                'Request-Id' => $requestId,
                'Request-Timestamp' => $timestamp,
                'Digest' => $digest,
                'Signature' => $signature,
                'Content-Type' => 'application/json',
            ])
            ->withBody($rawBody, 'application/json')
            ->post($this->baseUrl().self::CHECKOUT_PATH);

        $json = $response->json() ?? [];
        $paymentUrl = data_get($json, 'response.payment.url');
        $sessionId = data_get($json, 'response.payment.token_id') ?? data_get($json, 'response.order.session_id');

        if (! $response->successful() || ! is_string($paymentUrl) || ! str_starts_with($paymentUrl, 'https://')) {
            Log::warning('DOKU Checkout creation failed', [
                'order_number' => $order->order_number,
                'request_id' => $requestId,
                'http_status' => $response->status(),
                'provider_message' => data_get($json, 'message'),
            ]);

            throw new RuntimeException('Gagal membuat sesi pembayaran DOKU Checkout. Silakan coba kembali beberapa saat lagi.');
        }

        return Payment::create([
            'order_id' => $order->id,
            'provider' => 'doku',
            'invoice_number' => $invoiceNumber,
            'request_id' => $requestId,
            'session_id' => is_string($sessionId) ? $sessionId : null,
            'payment_url' => $paymentUrl,
            'amount' => (int) $order->grand_total,
            'currency' => 'IDR',
            'status' => PaymentStatus::Pending->value,
            'raw_response_redacted' => [
                'http_status' => $response->status(),
                'invoice_number' => $invoiceNumber,
                'env' => $this->environment(),
            ],
            'expired_at' => $order->payment_expires_at ?? now()->addMinutes($dueMinutes),
        ]);
    }

    public function fetchOrderStatus(Payment $payment): array
    {
        if (! $this->isConfigured()) {
            throw new DokuConfigurationException('Kredensial DOKU belum dikonfigurasi.');
        }

        $clientId = (string) config('services.doku.client_id');
        $secretKey = (string) config('services.doku.secret_key');
        $requestId = (string) Str::uuid();
        $timestamp = now()->utc()->format('Y-m-d\TH:i:s\Z');
        $targetPath = '/orders/v1/status/'.rawurlencode($payment->invoice_number);

        $signature = DokuSignature::signGet(
            $clientId,
            $requestId,
            $timestamp,
            $targetPath,
            $secretKey,
        );

        $response = Http::timeout(15)
            ->withHeaders([
                'Client-Id' => $clientId,
                'Request-Id' => $requestId,
                'Request-Timestamp' => $timestamp,
                'Signature' => $signature,
            ])
            ->get($this->baseUrl().$targetPath);

        $json = $response->json() ?? [];
        $txStatus = strtoupper((string) data_get($json, 'transaction.status', 'UNKNOWN'));
        $channel = data_get($json, 'channel.id') ?? data_get($json, 'service.id');

        return [
            'status' => $txStatus,
            'channel' => is_string($channel) ? $channel : null,
            'raw_redacted' => [
                'http_status' => $response->status(),
                'order_status' => data_get($json, 'order.status'),
                'transaction_status' => $txStatus,
                'channel' => $channel,
            ],
        ];
    }

    /**
     * Process an incoming DOKU Non-SNAP notification webhook with strict signature validation and idempotency.
     *
     * @return array{http_status: int, body: array<string, mixed>}
     */
    public function handleWebhookNotification(Request $request): array
    {
        $rawBody = $request->getContent();
        $payloadHash = hash('sha256', $rawBody);

        $headerClientId = $request->header('Client-Id');
        $headerRequestId = $request->header('Request-Id');
        $headerTimestamp = $request->header('Request-Timestamp');
        $headerSignature = $request->header('Signature');

        $targetPath = '/'.ltrim($request->getPathInfo(), '/');

        $verification = DokuSignature::verifyWebhook(
            $rawBody,
            $headerClientId,
            $headerRequestId,
            $headerTimestamp,
            $headerSignature,
            $targetPath,
            (string) config('services.doku.client_id', ''),
            (string) config('services.doku.secret_key', ''),
            (int) config('services.doku.replay_window_seconds', 900),
        );

        $decoded = json_decode($rawBody, true);
        if (! is_array($decoded)) {
            return ['http_status' => 400, 'body' => ['error' => 'Invalid JSON payload']];
        }

        $invoiceNumber = (string) data_get($decoded, 'order.invoice_number', '');
        $txStatus = strtoupper((string) data_get($decoded, 'transaction.status', 'UNKNOWN'));
        $channel = data_get($decoded, 'channel.id') ?? data_get($decoded, 'service.id');
        $amountRaw = data_get($decoded, 'order.amount');
        $currency = strtoupper((string) data_get($decoded, 'order.currency', 'IDR'));

        if (! $verification['valid']) {
            Log::warning('Rejected invalid DOKU webhook signature', [
                'reason' => $verification['reason'],
                'request_id' => $headerRequestId,
                'invoice_number' => $invoiceNumber,
            ]);

            PaymentEvent::create([
                'payment_id' => null,
                'provider' => 'doku',
                'provider_event_key' => 'invalid:'.$payloadHash.':'.Str::random(8),
                'request_id' => $headerRequestId,
                'invoice_number' => $invoiceNumber !== '' ? $invoiceNumber : null,
                'status' => 'REJECTED_'.strtoupper((string) $verification['reason']),
                'payload_hash' => $payloadHash,
                'validated' => false,
                'payload_redacted' => [
                    'reason' => $verification['reason'],
                    'tx_status' => $txStatus,
                ],
                'received_at' => now(),
            ]);

            return ['http_status' => 401, 'body' => ['error' => 'Invalid signature']];
        }

        $payment = Payment::query()->where('invoice_number', $invoiceNumber)->with('order')->first();
        if (! $payment || ! $payment->order) {
            return ['http_status' => 404, 'body' => ['error' => 'Payment invoice not found']];
        }

        if ((int) round((float) $amountRaw) !== (int) $payment->amount || $currency !== 'IDR') {
            Log::warning('DOKU webhook amount or currency mismatch', [
                'invoice_number' => $invoiceNumber,
                'expected_amount' => $payment->amount,
                'received_amount' => $amountRaw,
                'currency' => $currency,
            ]);

            return ['http_status' => 422, 'body' => ['error' => 'Amount or currency mismatch']];
        }

        $eventKey = sprintf(
            'doku:%s:%s:%s',
            $invoiceNumber,
            $txStatus,
            $headerRequestId ?: $payloadHash,
        );

        return DB::transaction(function () use ($eventKey, $payment, $headerRequestId, $invoiceNumber, $txStatus, $payloadHash, $channel): array {
            $existing = PaymentEvent::query()->where('provider_event_key', $eventKey)->lockForUpdate()->first();
            if ($existing) {
                return ['http_status' => 200, 'body' => ['status' => 'already_processed']];
            }

            $event = PaymentEvent::create([
                'payment_id' => $payment->id,
                'provider' => 'doku',
                'provider_event_key' => $eventKey,
                'request_id' => $headerRequestId,
                'invoice_number' => $invoiceNumber,
                'status' => $txStatus,
                'payload_hash' => $payloadHash,
                'validated' => true,
                'payload_redacted' => [
                    'invoice_number' => $invoiceNumber,
                    'transaction_status' => $txStatus,
                    'channel' => $channel,
                    'amount' => $payment->amount,
                ],
                'received_at' => now(),
            ]);

            $this->applyVerifiedTransactionStatus($payment, $txStatus, is_string($channel) ? $channel : null);

            $event->update(['processed_at' => now()]);

            return ['http_status' => 200, 'body' => ['status' => 'ok']];
        });
    }

    /**
     * Apply a verified transaction status from either a signed webhook or Check Status API.
     */
    public function applyVerifiedTransactionStatus(Payment $payment, string $txStatus, ?string $channel = null): void
    {
        $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();
        $lockedOrder = Order::query()->whereKey($lockedPayment->order_id)->lockForUpdate()->firstOrFail();

        if ($txStatus === 'SUCCESS') {
            // Idempotent guard: already finalized as paid.
            if ($lockedPayment->status === PaymentStatus::Paid->value
                && in_array($lockedOrder->status, OrderStatus::revenueStatuses(), true)) {
                return;
            }

            // Late success after expiry/cancellation must not oversell; flag for manual review.
            if (in_array($lockedOrder->status, [OrderStatus::Expired->value, OrderStatus::Cancelled->value], true)) {
                $lockedPayment->update([
                    'status' => PaymentStatus::NeedsReview->value,
                    'channel' => $channel ?? $lockedPayment->channel,
                    'paid_at' => now(),
                ]);
                $lockedOrder->update([
                    'status' => OrderStatus::NeedsReview->value,
                ]);

                return;
            }

            $consumed = $this->inventoryService->consumeReservationsForOrder($lockedOrder);

            if (! $consumed) {
                $lockedPayment->update([
                    'status' => PaymentStatus::NeedsReview->value,
                    'channel' => $channel ?? $lockedPayment->channel,
                    'paid_at' => now(),
                ]);
                $lockedOrder->update([
                    'status' => OrderStatus::NeedsReview->value,
                ]);

                return;
            }

            $lockedPayment->update([
                'status' => PaymentStatus::Paid->value,
                'channel' => $channel ?? $lockedPayment->channel,
                'paid_at' => now(),
            ]);

            $lockedOrder->update([
                'status' => OrderStatus::Paid->value,
                'paid_at' => now(),
            ]);

            CouponRedemption::query()
                ->where('order_id', $lockedOrder->id)
                ->where('status', 'reserved')
                ->update(['status' => 'redeemed']);

            $promoIds = $lockedOrder->items()->whereNotNull('promotion_id')->pluck('promotion_id')->unique();
            if ($promoIds->isNotEmpty()) {
                Promotion::query()->whereIn('id', $promoIds)->increment('usage_count');
            }

            return;
        }

        // Per DOKU Checkout docs: FAILED on one channel does not close the checkout session
        // because buyers may switch payment method before payment_expires_at.
        if ($txStatus === 'FAILED') {
            if ($lockedPayment->status === PaymentStatus::Pending->value) {
                $lockedPayment->update([
                    'channel' => $channel ?? $lockedPayment->channel,
                ]);
            }
        }
    }
}
