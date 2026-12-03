<?php

namespace App\Services\Catalog;

use App\Models\Product;
use App\Services\Pricing\PricingService;
use Illuminate\Support\Collection;

class ProductPresenter
{
    public function __construct(private readonly PricingService $pricingService) {}

    /**
     * @param  Collection<int, \App\Models\Promotion>|null  $livePromotions
     * @return array<string, mixed>
     */
    public function card(Product $product, ?Collection $livePromotions = null, array $wishlistedIds = []): array
    {
        $pricing = $this->pricingService->resolveProductPricing($product, null, $livePromotions);
        $images = $product->images;
        $primary = $images->first();
        $secondary = $images->skip(1)->first();

        $activeVariants = $product->variants->where('is_active', true);
        $totalAvailable = $activeVariants->sum(fn ($v) => max(0, (int) $v->stock_on_hand - (int) $v->stock_reserved));
        $colors = $activeVariants->unique('color')->map(fn ($v) => [
            'name' => $v->color,
            'hex' => $v->color_hex ?? '#191919',
        ])->values()->all();
        $sizes = $activeVariants->pluck('size')->unique()->values()->all();

        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'category' => $product->category ? [
                'id' => $product->category->id,
                'name' => $product->category->name,
                'slug' => $product->category->slug,
            ] : null,
            'base_price' => $pricing['original_price'],
            'final_price' => $pricing['final_price'],
            'has_promo' => $pricing['has_promo'],
            'promotion_name' => $pricing['promotion']?->name,
            'promotion_kind' => $pricing['promotion']?->kind,
            'promotion_ends_at' => $pricing['promotion']?->ends_at?->toIso8601String(),
            'label' => $pricing['has_promo'] ? 'sale' : $product->label,
            'is_new' => (bool) $product->is_new,
            'is_featured' => (bool) $product->is_featured,
            'primary_image' => [
                'url' => $primary?->image_url ?? '/images/fallback-garment.svg',
                'alt' => $primary?->alt_text ?? $product->name,
                'credit' => $primary?->source_credit,
            ],
            'hover_image' => $secondary ? [
                'url' => $secondary->image_url,
                'alt' => $secondary->alt_text,
            ] : null,
            'colors' => $colors,
            'sizes' => $sizes,
            'total_available_stock' => $totalAvailable,
            'in_stock' => $totalAvailable > 0,
            'is_wishlisted' => in_array($product->id, $wishlistedIds, true),
        ];
    }

    /**
     * @param  Collection<int, \App\Models\Promotion>|null  $livePromotions
     * @return array<string, mixed>
     */
    public function detail(Product $product, ?Collection $livePromotions = null, array $wishlistedIds = []): array
    {
        $card = $this->card($product, $livePromotions, $wishlistedIds);

        $sizeOrder = ['XS' => 1, 'S' => 2, 'M' => 3, 'L' => 4, 'XL' => 5, 'XXL' => 6, '28' => 10, '30' => 11, '32' => 12, '34' => 13, 'One Size' => 99];

        $variants = $product->variants
            ->where('is_active', true)
            ->sortBy(fn ($v) => sprintf('%s-%03d-%s', $v->color, $sizeOrder[$v->size] ?? 50, $v->size))
            ->values()
            ->map(function ($variant) use ($product, $livePromotions) {
                $vp = $this->pricingService->resolveProductPricing($product, $variant, $livePromotions);

                return [
                    'id' => $variant->id,
                    'sku' => $variant->sku,
                    'size' => $variant->size,
                    'color' => $variant->color,
                    'color_hex' => $variant->color_hex ?? '#191919',
                    'original_price' => $vp['original_price'],
                    'final_price' => $vp['final_price'],
                    'has_promo' => $vp['has_promo'],
                    'available_stock' => max(0, (int) $variant->stock_on_hand - (int) $variant->stock_reserved),
                    'weight_grams' => (int) $variant->weight_grams,
                ];
            })
            ->all();

        $images = $product->images->map(fn ($img) => [
            'id' => $img->id,
            'url' => $img->image_url,
            'alt' => $img->alt_text,
            'is_primary' => (bool) $img->is_primary,
            'source_type' => $img->source_type,
            'source_credit' => $img->source_credit,
        ])->values()->all();

        if ($images === []) {
            $images[] = [
                'id' => 0,
                'url' => '/images/fallback-garment.svg',
                'alt' => $product->name,
                'is_primary' => true,
                'source_type' => 'local',
                'source_credit' => null,
            ];
        }

        return array_merge($card, [
            'description' => $product->description,
            'material' => $product->material,
            'care_text' => $product->care_text,
            'size_guide' => $product->size_guide,
            'seo_title' => $product->seo_title,
            'seo_description' => $product->seo_description,
            'collections' => $product->collections->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
            ])->values()->all(),
            'images' => $images,
            'variants' => $variants,
        ]);
    }
}
