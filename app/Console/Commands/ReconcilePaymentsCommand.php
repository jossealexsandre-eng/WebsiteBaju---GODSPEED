<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\Order\OrderService;
use App\Services\Payment\DokuCheckoutService;
use Illuminate\Console\Command;

class ReconcilePaymentsCommand extends Command
{
    protected $signature = 'godspeed:reconcile-payments';

    protected $description = 'Rekonsiliasi pembayaran tertunda dengan DOKU Check Status API dan lepaskan reservasi stok yang kedaluwarsa';

    public function handle(DokuCheckoutService $doku, OrderService $orderService): int
    {
        $pendingOrders = Order::query()
            ->where('status', OrderStatus::PendingPayment->value)
            ->with('latestPayment')
            ->get();

        $checked = 0;
        $expired = 0;

        foreach ($pendingOrders as $order) {
            $payment = $order->latestPayment;

            if ($payment && $doku->isConfigured()) {
                try {
                    $statusResult = $doku->fetchOrderStatus($payment);
                    $checked++;
                    if ($statusResult['status'] === 'SUCCESS') {
                        $doku->applyVerifiedTransactionStatus($payment, 'SUCCESS', $statusResult['channel']);
                        continue;
                    }
                } catch (\Throwable $e) {
                    $this->warn("Gagal memeriksa status {$payment->invoice_number}: {$e->getMessage()}");
                }
            }

            if ($order->payment_expires_at && $order->payment_expires_at->isPast()) {
                $orderService->expireOrder($order);
                $expired++;
            }
        }

        $this->info("Rekonsiliasi selesai. Diperiksa via DOKU: {$checked}, kedaluwarsa & stok dilepas: {$expired}.");

        return self::SUCCESS;
    }
}
