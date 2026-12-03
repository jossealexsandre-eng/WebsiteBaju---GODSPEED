<?php

namespace App\Services\Payment;

use App\Models\Order;
use App\Models\Payment;

interface PaymentGatewayInterface
{
    public function isConfigured(): bool;

    public function environment(): string;

    public function createCheckoutPayment(Order $order): Payment;

    /**
     * @return array{status: string, channel: ?string, raw_redacted: array<string, mixed>}
     */
    public function fetchOrderStatus(Payment $payment): array;
}
