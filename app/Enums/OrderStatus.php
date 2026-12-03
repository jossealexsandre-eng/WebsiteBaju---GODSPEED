<?php

namespace App\Enums;

enum OrderStatus: string
{
    case PendingPayment = 'pending_payment';
    case Paid = 'paid';
    case Processing = 'processing';
    case Shipped = 'shipped';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';
    case Expired = 'expired';
    case NeedsReview = 'needs_review';

    public function label(): string
    {
        return match ($this) {
            self::PendingPayment => 'Menunggu pembayaran',
            self::Paid => 'Pembayaran diterima',
            self::Processing => 'Sedang diproses',
            self::Shipped => 'Dikirim',
            self::Delivered => 'Selesai',
            self::Cancelled => 'Dibatalkan',
            self::Expired => 'Kedaluwarsa',
            self::NeedsReview => 'Perlu peninjauan',
        };
    }

    /** @return list<string> */
    public static function revenueStatuses(): array
    {
        return [
            self::Paid->value,
            self::Processing->value,
            self::Shipped->value,
            self::Delivered->value,
        ];
    }

    /** @return list<string> */
    public static function fulfillmentTransitions(string $current): array
    {
        return match ($current) {
            self::Paid->value => [self::Processing->value, self::Shipped->value, self::Delivered->value],
            self::Processing->value => [self::Shipped->value, self::Delivered->value],
            self::Shipped->value => [self::Delivered->value],
            self::PendingPayment->value => [self::Cancelled->value, self::Expired->value],
            self::NeedsReview->value => [self::Paid->value, self::Processing->value, self::Cancelled->value],
            default => [],
        };
    }
}
