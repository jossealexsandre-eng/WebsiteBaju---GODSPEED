<?php

namespace App\Services\Payment;

use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Local automated test double ONLY. Never bound outside automated PHPUnit test cases.
 */
class MockPaymentGateway implements PaymentGatewayInterface
{
    public function isConfigured(): bool
    {
        return app()->environment('testing');
    }

    public function environment(): string
    {
        return 'testing_mock';
    }

    public function createCheckoutPayment(Order $order): Payment
    {
        if (! app()->environment('testing')) {
            throw new RuntimeException('MockPaymentGateway may only be executed inside automated tests.');
        }

        $invoiceNumber = $order->order_number;

        return Payment::create([
            'order_id' => $order->id,
            'provider' => 'doku_test_mock',
            'invoice_number' => $invoiceNumber,
            'request_id' => (string) Str::uuid(),
            'session_id' => 'MOCK-SESSION-'.Str::random(10),
            'payment_url' => 'https://sandbox.doku.example/mock-checkout/'.$invoiceNumber,
            'amount' => (int) $order->grand_total,
            'currency' => 'IDR',
            'status' => PaymentStatus::Pending->value,
            'expired_at' => $order->payment_expires_at ?? now()->addMinutes(60),
        ]);
    }

    public function fetchOrderStatus(Payment $payment): array
    {
        return [
            'status' => 'PENDING',
            'channel' => 'MOCK_TEST_CHANNEL',
            'raw_redacted' => ['mock' => true],
        ];
    }
}
