<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

class Promotion extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'kind',
        'banner_text',
        'discount_type',
        'discount_value',
        'priority',
        'starts_at',
        'ends_at',
        'is_active',
        'usage_cap',
        'usage_count',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'integer',
            'priority' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
            'usage_cap' => 'integer',
            'usage_count' => 'integer',
        ];
    }

    public function scopeLive(Builder $query, ?Carbon $at = null): Builder
    {
        $now = $at ?? now();

        return $query
            ->where('is_active', true)
            ->where('starts_at', '<=', $now)
            ->where('ends_at', '>=', $now)
            ->where(function (Builder $q) {
                $q->whereNull('usage_cap')
                    ->orWhereColumn('usage_count', '<', 'usage_cap');
            });
    }

    public function calculateUnitDiscount(int $unitPrice): int
    {
        if ($unitPrice <= 0) {
            return 0;
        }

        if ($this->discount_type === 'percent') {
            $pct = max(0, min(95, (int) $this->discount_value));

            return (int) floor(($unitPrice * $pct) / 100);
        }

        return min($unitPrice, max(0, (int) $this->discount_value));
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'promotion_products')->withTimestamps();
    }
}
