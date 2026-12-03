<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'user_id',
        'shipping_rate_id',
        'shipping_method_snapshot',
        'tracking_number',
        'subtotal',
        'promo_discount',
        'coupon_discount',
        'shipping_cost',
        'tax_amount',
        'grand_total',
        'currency',
        'discount_code',
        'status',
        'notes',
        'payment_expires_at',
        'placed_at',
        'paid_at',
        'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'promo_discount' => 'integer',
            'coupon_discount' => 'integer',
            'shipping_cost' => 'integer',
            'tax_amount' => 'integer',
            'grand_total' => 'integer',
            'payment_expires_at' => 'datetime',
            'placed_at' => 'datetime',
            'paid_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    protected $appends = ['status_label'];

    public function getStatusLabelAttribute(): string
    {
        $status = (string) ($this->status ?? '');

        return OrderStatus::tryFrom($status)?->label() ?? $status;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function shippingRate(): BelongsTo
    {
        return $this->belongsTo(ShippingRate::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function address(): HasOne
    {
        return $this->hasOne(OrderAddress::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function latestPayment(): HasOne
    {
        return $this->hasOne(Payment::class)->latestOfMany();
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(StockReservation::class);
    }

    public function couponRedemption(): HasOne
    {
        return $this->hasOne(CouponRedemption::class);
    }
}
