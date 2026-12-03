<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductVariant extends Model
{
    protected $fillable = [
        'product_id',
        'sku',
        'size',
        'color',
        'color_hex',
        'price_override',
        'weight_grams',
        'stock_on_hand',
        'stock_reserved',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'price_override' => 'integer',
            'weight_grams' => 'integer',
            'stock_on_hand' => 'integer',
            'stock_reserved' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected $appends = ['available_stock'];

    public function getAvailableStockAttribute(): int
    {
        return max(0, (int) $this->stock_on_hand - (int) $this->stock_reserved);
    }

    public function effectivePrice(?Product $product = null): int
    {
        if ($this->price_override !== null) {
            return (int) $this->price_override;
        }

        $owner = $product ?? $this->product;

        return (int) ($owner?->base_price ?? 0);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(StockReservation::class);
    }

    public function inventoryMovements(): HasMany
    {
        return $this->hasMany(InventoryMovement::class);
    }
}
