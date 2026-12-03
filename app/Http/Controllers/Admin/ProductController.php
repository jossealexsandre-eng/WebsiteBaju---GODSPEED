<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Collection;
use App\Models\InventoryMovement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Services\Inventory\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = trim((string) $request->query('status', ''));
        $categoryId = $request->query('category_id');

        $products = Product::query()
            ->with(['category:id,name', 'images', 'variants'])
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('slug', 'like', "%{$search}%"))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->when($categoryId, fn ($q) => $q->where('category_id', $categoryId))
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(function (Product $p) {
                $totalStock = $p->variants->sum(fn ($v) => max(0, $v->stock_on_hand - $v->stock_reserved));

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'slug' => $p->slug,
                    'category_name' => $p->category?->name,
                    'base_price' => $p->base_price,
                    'status' => $p->status,
                    'is_featured' => $p->is_featured,
                    'is_new' => $p->is_new,
                    'label' => $p->label,
                    'variants_count' => $p->variants->count(),
                    'total_available_stock' => $totalStock,
                    'image_url' => $p->images->first()?->image_url ?? '/images/fallback-garment.svg',
                ];
            });

        return Inertia::render('admin/products/index', [
            'products' => $products,
            'categories' => Category::query()->orderBy('sort_order')->get(['id', 'name']),
            'filters' => [
                'q' => $search,
                'status' => $status,
                'category_id' => $categoryId ? (string) $categoryId : '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/products/form', [
            'product' => null,
            'categories' => Category::query()->orderBy('sort_order')->get(['id', 'name']),
            'collections' => Collection::query()->orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:200', 'unique:products,slug'],
            'description' => ['required', 'string'],
            'material' => ['nullable', 'string', 'max:255'],
            'care_text' => ['nullable', 'string'],
            'size_guide' => ['nullable', 'string'],
            'base_price' => ['required', 'integer', 'min:1000'],
            'compare_at_price' => ['nullable', 'integer', 'min:0'],
            'label' => ['nullable', 'in:bestseller,new,sale'],
            'status' => ['required', 'in:draft,active,archived'],
            'is_featured' => ['boolean'],
            'is_new' => ['boolean'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
            'collection_ids' => ['array'],
            'collection_ids.*' => ['integer', 'exists:collections,id'],
            'initial_variants' => ['array'],
            'initial_variants.*.sku' => ['required', 'string', 'max:80', 'distinct', 'unique:product_variants,sku'],
            'initial_variants.*.size' => ['required', 'string', 'max:32'],
            'initial_variants.*.color' => ['required', 'string', 'max:64'],
            'initial_variants.*.color_hex' => ['nullable', 'string', 'max:16'],
            'initial_variants.*.price_override' => ['nullable', 'integer', 'min:0'],
            'initial_variants.*.stock_on_hand' => ['required', 'integer', 'min:0'],
            'image_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['nullable', 'url', 'max:600'],
            'image_alt' => ['nullable', 'string', 'max:255'],
        ]);

        $slug = ! empty($validated['slug']) ? Str::slug($validated['slug']) : Str::slug($validated['name']);
        if (Product::query()->withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.strtolower(Str::random(4));
        }

        $product = DB::transaction(function () use ($validated, $slug, $request): Product {
            $product = Product::create([
                'category_id' => $validated['category_id'],
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => $validated['description'],
                'material' => $validated['material'] ?? null,
                'care_text' => $validated['care_text'] ?? null,
                'size_guide' => $validated['size_guide'] ?? null,
                'base_price' => $validated['base_price'],
                'compare_at_price' => $validated['compare_at_price'] ?? null,
                'label' => $validated['label'] ?? null,
                'status' => $validated['status'],
                'is_featured' => (bool) ($validated['is_featured'] ?? false),
                'is_new' => (bool) ($validated['is_new'] ?? false),
                'seo_title' => $validated['seo_title'] ?? null,
                'seo_description' => $validated['seo_description'] ?? null,
            ]);

            if (! empty($validated['collection_ids'])) {
                $product->collections()->sync($validated['collection_ids']);
            }

            foreach ($validated['initial_variants'] ?? [] as $v) {
                $variant = ProductVariant::create([
                    'product_id' => $product->id,
                    'sku' => strtoupper(trim($v['sku'])),
                    'size' => trim($v['size']),
                    'color' => trim($v['color']),
                    'color_hex' => $v['color_hex'] ?: '#191919',
                    'price_override' => $v['price_override'] ?? null,
                    'stock_on_hand' => (int) $v['stock_on_hand'],
                    'stock_reserved' => 0,
                    'is_active' => true,
                ]);

                if ($variant->stock_on_hand > 0) {
                    InventoryMovement::create([
                        'product_variant_id' => $variant->id,
                        'quantity_delta' => $variant->stock_on_hand,
                        'movement_type' => 'admin_adjust',
                        'reference_type' => Product::class,
                        'reference_id' => $product->id,
                        'actor_id' => $request->user()->id,
                        'reason' => 'Stok awal produk baru dari Admin',
                    ]);
                }
            }

            if ($request->hasFile('image_file')) {
                $path = $request->file('image_file')->store('products', 'public');
                ProductImage::create([
                    'product_id' => $product->id,
                    'image_url' => Storage::url($path),
                    'alt_text' => $validated['image_alt'] ?: $product->name,
                    'sort_order' => 0,
                    'is_primary' => true,
                    'source_type' => 'upload',
                ]);
            } elseif (! empty($validated['image_url'])) {
                ProductImage::create([
                    'product_id' => $product->id,
                    'image_url' => $validated['image_url'],
                    'alt_text' => $validated['image_alt'] ?: $product->name,
                    'sort_order' => 0,
                    'is_primary' => true,
                    'source_type' => 'unsplash',
                ]);
            }

            AuditLog::record($request->user()->id, 'product.created', Product::class, $product->id, null, [
                'name' => $product->name,
                'base_price' => $product->base_price,
                'status' => $product->status,
            ]);

            return $product;
        });

        return redirect()->route('admin.products.edit', $product->id)
            ->with('success', 'Produk berhasil dibuat. Anda dapat mengelola varian dan galeri di sini.');
    }

    public function edit(Product $product): Response
    {
        $product->load([
            'collections:id',
            'images',
            'variants' => fn ($q) => $q->orderBy('color')->orderBy('size'),
        ]);

        return Inertia::render('admin/products/form', [
            'product' => [
                ...$product->toArray(),
                'collection_ids' => $product->collections->pluck('id')->all(),
            ],
            'categories' => Category::query()->orderBy('sort_order')->get(['id', 'name']),
            'collections' => Collection::query()->orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['required', 'string', 'max:200', Rule::unique('products', 'slug')->ignore($product->id)],
            'description' => ['required', 'string'],
            'material' => ['nullable', 'string', 'max:255'],
            'care_text' => ['nullable', 'string'],
            'size_guide' => ['nullable', 'string'],
            'base_price' => ['required', 'integer', 'min:1000'],
            'compare_at_price' => ['nullable', 'integer', 'min:0'],
            'label' => ['nullable', 'in:bestseller,new,sale'],
            'status' => ['required', 'in:draft,active,archived'],
            'is_featured' => ['boolean'],
            'is_new' => ['boolean'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
            'collection_ids' => ['array'],
            'collection_ids.*' => ['integer', 'exists:collections,id'],
        ]);

        $old = $product->only(['name', 'base_price', 'status', 'is_featured']);

        $product->update([
            'category_id' => $validated['category_id'],
            'name' => $validated['name'],
            'slug' => Str::slug($validated['slug']),
            'description' => $validated['description'],
            'material' => $validated['material'] ?? null,
            'care_text' => $validated['care_text'] ?? null,
            'size_guide' => $validated['size_guide'] ?? null,
            'base_price' => $validated['base_price'],
            'compare_at_price' => $validated['compare_at_price'] ?? null,
            'label' => $validated['label'] ?? null,
            'status' => $validated['status'],
            'is_featured' => (bool) ($validated['is_featured'] ?? false),
            'is_new' => (bool) ($validated['is_new'] ?? false),
            'seo_title' => $validated['seo_title'] ?? null,
            'seo_description' => $validated['seo_description'] ?? null,
        ]);

        $product->collections()->sync($validated['collection_ids'] ?? []);

        AuditLog::record($request->user()->id, 'product.updated', Product::class, $product->id, $old, $product->only(['name', 'base_price', 'status', 'is_featured']));

        return back()->with('success', 'Perubahan produk disimpan.');
    }

    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $hasOrders = OrderItem::query()->where('product_id', $product->id)->exists();

        if ($hasOrders) {
            $product->update(['status' => 'archived']);
            AuditLog::record($request->user()->id, 'product.archived', Product::class, $product->id, null, ['status' => 'archived']);

            return redirect()->route('admin.products.index')
                ->with('warning', 'Produk memiliki riwayat pesanan sehingga diarsipkan, bukan dihapus permanen.');
        }

        $product->update(['status' => 'archived']);
        $product->delete();
        AuditLog::record($request->user()->id, 'product.soft_deleted', Product::class, $product->id);

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil diarsipkan.');
    }

    public function storeImage(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'image_file' => ['required_without:image_url', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_url' => ['required_without:image_file', 'nullable', 'url', 'max:600'],
            'alt_text' => ['required', 'string', 'max:255'],
            'source_credit' => ['nullable', 'string', 'max:255'],
            'is_primary' => ['boolean'],
        ]);

        $url = $validated['image_url'] ?? null;
        $sourceType = 'unsplash';

        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('products', 'public');
            $url = Storage::url($path);
            $sourceType = 'upload';
        }

        $makePrimary = (bool) ($validated['is_primary'] ?? false) || $product->images()->count() === 0;
        if ($makePrimary) {
            $product->images()->update(['is_primary' => false]);
        }

        ProductImage::create([
            'product_id' => $product->id,
            'image_url' => $url,
            'alt_text' => $validated['alt_text'],
            'sort_order' => $product->images()->count(),
            'is_primary' => $makePrimary,
            'source_type' => $sourceType,
            'source_credit' => $validated['source_credit'] ?? null,
        ]);

        return back()->with('success', 'Gambar produk ditambahkan.');
    }

    public function setPrimaryImage(Product $product, ProductImage $image): RedirectResponse
    {
        abort_unless((int) $image->product_id === (int) $product->id, 404);

        $product->images()->update(['is_primary' => false]);
        $image->update(['is_primary' => true]);

        return back()->with('success', 'Foto utama diperbarui.');
    }

    public function destroyImage(Product $product, ProductImage $image): RedirectResponse
    {
        abort_unless((int) $image->product_id === (int) $product->id, 404);

        $wasPrimary = $image->is_primary;
        $image->delete();

        if ($wasPrimary) {
            $product->images()->orderBy('sort_order')->first()?->update(['is_primary' => true]);
        }

        return back()->with('success', 'Gambar dihapus.');
    }

    public function storeVariant(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:80', 'unique:product_variants,sku'],
            'size' => ['required', 'string', 'max:32'],
            'color' => ['required', 'string', 'max:64'],
            'color_hex' => ['nullable', 'string', 'max:16'],
            'price_override' => ['nullable', 'integer', 'min:0'],
            'weight_grams' => ['nullable', 'integer', 'min:10'],
            'stock_on_hand' => ['required', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $variant = ProductVariant::create([
            'product_id' => $product->id,
            'sku' => strtoupper(trim($validated['sku'])),
            'size' => trim($validated['size']),
            'color' => trim($validated['color']),
            'color_hex' => $validated['color_hex'] ?: '#191919',
            'price_override' => $validated['price_override'] ?? null,
            'weight_grams' => $validated['weight_grams'] ?? 400,
            'stock_on_hand' => (int) $validated['stock_on_hand'],
            'stock_reserved' => 0,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        if ($variant->stock_on_hand > 0) {
            InventoryMovement::create([
                'product_variant_id' => $variant->id,
                'quantity_delta' => $variant->stock_on_hand,
                'movement_type' => 'admin_adjust',
                'reference_type' => ProductVariant::class,
                'reference_id' => $variant->id,
                'actor_id' => $request->user()->id,
                'reason' => 'Varian baru dibuat oleh Admin',
            ]);
        }

        return back()->with('success', "Varian {$variant->sku} ditambahkan.");
    }

    public function adjustVariantStock(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        abort_unless((int) $variant->product_id === (int) $product->id, 404);

        $validated = $request->validate([
            'stock_on_hand' => ['required', 'integer', 'min:0'],
            'price_override' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $this->inventoryService->adjustStockByAdmin(
            $variant,
            (int) $validated['stock_on_hand'],
            $validated['reason'],
            $request->user()->id,
        );

        $variant->update([
            'price_override' => $validated['price_override'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? $variant->is_active),
        ]);

        return back()->with('success', "Stok & detail varian {$variant->sku} diperbarui.");
    }

    public function destroyVariant(Product $product, ProductVariant $variant): RedirectResponse
    {
        abort_unless((int) $variant->product_id === (int) $product->id, 404);

        if ($variant->stock_reserved > 0 || OrderItem::query()->where('product_variant_id', $variant->id)->exists()) {
            $variant->update(['is_active' => false]);

            return back()->with('warning', 'Varian memiliki riwayat pesanan atau reservasi aktif sehingga dinonaktifkan.');
        }

        $variant->delete();

        return back()->with('success', 'Varian dihapus.');
    }
}
