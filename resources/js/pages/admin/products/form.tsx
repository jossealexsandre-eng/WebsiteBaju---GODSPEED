import { AdminLayout } from '@/layouts/AdminLayout';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface VariantRow {
    id: number;
    sku: string;
    size: string;
    color: string;
    color_hex: string | null;
    price_override: number | null;
    stock_on_hand: number;
    stock_reserved: number;
    available_stock: number;
    is_active: boolean;
}

interface ImageRow {
    id: number;
    image_url: string;
    alt_text: string;
    is_primary: boolean;
    source_type: string;
    source_credit: string | null;
}

interface ProductEditModel {
    id: number;
    category_id: number;
    name: string;
    slug: string;
    description: string;
    material: string | null;
    care_text: string | null;
    size_guide: string | null;
    base_price: number;
    compare_at_price: number | null;
    label: string | null;
    status: string;
    is_featured: boolean;
    is_new: boolean;
    seo_title: string | null;
    seo_description: string | null;
    collection_ids: number[];
    images: ImageRow[];
    variants: VariantRow[];
}

interface AdminProductFormProps {
    product: ProductEditModel | null;
    categories: { id: number; name: string }[];
    collections: { id: number; name: string }[];
}

export default function AdminProductFormPage({ product, categories, collections }: AdminProductFormProps) {
    const isEdit = product !== null;

    const form = useForm({
        category_id: product?.category_id ?? categories[0]?.id ?? 0,
        name: product?.name ?? '',
        slug: product?.slug ?? '',
        description: product?.description ?? '',
        material: product?.material ?? '',
        care_text: product?.care_text ?? '',
        size_guide: product?.size_guide ?? '',
        base_price: product?.base_price ?? 299000,
        compare_at_price: product?.compare_at_price ?? ('' as number | ''),
        label: product?.label ?? '',
        status: product?.status ?? 'active',
        is_featured: product?.is_featured ?? false,
        is_new: product?.is_new ?? true,
        seo_title: product?.seo_title ?? '',
        seo_description: product?.seo_description ?? '',
        collection_ids: product?.collection_ids ?? ([] as number[]),
        image_file: null as File | null,
        image_url: '',
        image_alt: '',
        initial_variants: isEdit
            ? []
            : [{ sku: '', size: 'M', color: 'Black', color_hex: '#191919', stock_on_hand: 10 }],
    });

    const newImageForm = useForm({
        image_file: null as File | null,
        image_url: '',
        alt_text: product?.name ?? '',
        source_credit: '',
        is_primary: false,
    });

    const newVariantForm = useForm({
        sku: '',
        size: 'M',
        color: 'Black',
        color_hex: '#191919',
        price_override: '' as string | number,
        weight_grams: 400,
        stock_on_hand: 10,
        is_active: true,
    });

    const [stockDrafts, setStockDrafts] = useState<Record<number, { stock: string; reason: string; price: string }>>(() => {
        const init: Record<number, { stock: string; reason: string; price: string }> = {};
        product?.variants.forEach((v) => {
            init[v.id] = {
                stock: String(v.stock_on_hand),
                reason: 'Penyesuaian stok rutin',
                price: v.price_override !== null ? String(v.price_override) : '',
            };
        });
        return init;
    });

    const toggleCollection = (id: number) => {
        const exists = form.data.collection_ids.includes(id);
        form.setData(
            'collection_ids',
            exists ? form.data.collection_ids.filter((c) => c !== id) : [...form.data.collection_ids, id],
        );
    };

    const submitProduct = (e: FormEvent) => {
        e.preventDefault();
        if (isEdit && product) {
            form.patch(`/admin/products/${product.id}`, { preserveScroll: true });
        } else {
            form.post('/admin/products', { forceFormData: true });
        }
    };

    const submitNewImage = (e: FormEvent) => {
        e.preventDefault();
        if (!product) return;
        newImageForm.post(`/admin/products/${product.id}/images`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => newImageForm.reset('image_file', 'image_url', 'source_credit'),
        });
    };

    const submitNewVariant = (e: FormEvent) => {
        e.preventDefault();
        if (!product) return;
        newVariantForm.post(`/admin/products/${product.id}/variants`, {
            preserveScroll: true,
            onSuccess: () => newVariantForm.reset('sku', 'price_override'),
        });
    };

    const adjustStock = (variant: VariantRow) => {
        if (!product) return;
        const draft = stockDrafts[variant.id];
        if (!draft) return;

        router.patch(
            `/admin/products/${product.id}/variants/${variant.id}`,
            {
                stock_on_hand: Number(draft.stock),
                price_override: draft.price.trim() === '' ? null : Number(draft.price),
                reason: draft.reason.trim() || 'Penyesuaian stok admin',
                is_active: variant.is_active,
            },
            { preserveScroll: true },
        );
    };

    return (
        <AdminLayout
            title={isEdit ? `Edit: ${product.name}` : 'Tambah Produk Baru'}
            subtitle={isEdit ? `Kelola detail, galeri foto, serta varian SKU dan stok.` : 'Buat produk baru lengkap dengan varian awal dan foto utama.'}
            actions={
                <div className="flex gap-2">
                    {isEdit && (
                        <Link
                            href={`/products/${product.slug}`}
                            target="_blank"
                            className="inline-flex min-h-[42px] items-center border border-[#191919] px-4 text-xs uppercase"
                        >
                            Lihat di Toko
                        </Link>
                    )}
                    <Link
                        href="/admin/products"
                        className="inline-flex min-h-[42px] items-center border border-[var(--gs-border)] bg-[var(--gs-surface)] px-4 text-xs uppercase"
                    >
                        Kembali
                    </Link>
                </div>
            }
        >
            <Head title={`${isEdit ? 'Edit Produk' : 'Produk Baru'} | Admin GodSpeed.`} />

            <div className="space-y-8">
                <form onSubmit={submitProduct} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-6">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Informasi Utama Produk</h2>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label htmlFor="prod-name" className="block text-xs font-medium uppercase">Nama Produk</label>
                            <input
                                id="prod-name"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="Contoh: GS Heavyweight Overshirt"
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {form.errors.name && <p className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.name}</p>}
                        </div>

                        <div>
                            <label htmlFor="prod-slug" className="block text-xs font-medium uppercase">Slug URL (Opsional saat buat)</label>
                            <input
                                id="prod-slug"
                                value={form.data.slug}
                                onChange={(e) => form.setData('slug', e.target.value)}
                                placeholder="otomatis-dari-nama"
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {form.errors.slug && <p className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.slug}</p>}
                        </div>

                        <div>
                            <label htmlFor="prod-cat" className="block text-xs font-medium uppercase">Kategori</label>
                            <select
                                id="prod-cat"
                                value={form.data.category_id}
                                onChange={(e) => form.setData('category_id', Number(e.target.value))}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            >
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="prod-price" className="block text-xs font-medium uppercase">Harga Dasar (IDR Integer)</label>
                            <input
                                id="prod-price"
                                type="number"
                                min={1000}
                                required
                                value={form.data.base_price}
                                onChange={(e) => form.setData('base_price', Number(e.target.value))}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm tabular-nums"
                            />
                            {form.errors.base_price && <p className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.base_price}</p>}
                        </div>

                        <div>
                            <label htmlFor="prod-status" className="block text-xs font-medium uppercase">Status Publikasi</label>
                            <select
                                id="prod-status"
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            >
                                <option value="active">Active (Tampil di Toko)</option>
                                <option value="draft">Draft (Disembunyikan)</option>
                                <option value="archived">Archived</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="prod-label" className="block text-xs font-medium uppercase">Label Opsional</label>
                            <select
                                id="prod-label"
                                value={form.data.label ?? ''}
                                onChange={(e) => form.setData('label', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            >
                                <option value="">Tanpa Label</option>
                                <option value="new">New</option>
                                <option value="bestseller">Bestseller</option>
                                <option value="sale">Sale</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="prod-desc" className="block text-xs font-medium uppercase">Deskripsi Produk</label>
                        <textarea
                            id="prod-desc"
                            rows={3}
                            required
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                            className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-3 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <label htmlFor="prod-mat" className="block text-xs font-medium uppercase">Material</label>
                            <input
                                id="prod-mat"
                                value={form.data.material}
                                onChange={(e) => form.setData('material', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                            />
                        </div>
                        <div>
                            <label htmlFor="prod-care" className="block text-xs font-medium uppercase">Panduan Perawatan</label>
                            <input
                                id="prod-care"
                                value={form.data.care_text}
                                onChange={(e) => form.setData('care_text', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                            />
                        </div>
                        <div>
                            <label htmlFor="prod-guide" className="block text-xs font-medium uppercase">Panduan Ukuran</label>
                            <textarea
                                id="prod-guide"
                                rows={2}
                                value={form.data.size_guide}
                                onChange={(e) => form.setData('size_guide', e.target.value)}
                                className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-2.5 text-xs"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-6 border-t border-[var(--gs-hairline)] pt-4 text-xs">
                        <label className="flex min-h-[40px] items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_featured}
                                onChange={(e) => form.setData('is_featured', e.target.checked)}
                                className="h-4 w-4 accent-[#191919]"
                            />
                            <span>Tampilkan di Ready-to-Wear Home (Featured)</span>
                        </label>
                        <label className="flex min-h-[40px] items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_new}
                                onChange={(e) => form.setData('is_new', e.target.checked)}
                                className="h-4 w-4 accent-[#191919]"
                            />
                            <span>Tandai sebagai New Arrival</span>
                        </label>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase">Koleksi</p>
                        <div className="mt-2 flex flex-wrap gap-3">
                            {collections.map((col) => (
                                <label key={col.id} className="inline-flex min-h-[40px] items-center gap-2 border border-[var(--gs-border)] px-3 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={form.data.collection_ids.includes(col.id)}
                                        onChange={() => toggleCollection(col.id)}
                                        className="h-4 w-4 accent-[#191919]"
                                    />
                                    <span>{col.name}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {!isEdit && (
                        <div className="space-y-4 border-t border-[var(--gs-border)] pt-5">
                            <h3 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Varian Awal &amp; Foto Utama (Opsional, dapat ditambah lagi setelah simpan)
                            </h3>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                                <input
                                    placeholder="SKU unik (mis. GS-NEW-BLK-M)"
                                    value={form.data.initial_variants[0]?.sku ?? ''}
                                    onChange={(e) => {
                                        const next = [...form.data.initial_variants];
                                        next[0] = { ...next[0], sku: e.target.value };
                                        form.setData('initial_variants', next);
                                    }}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs uppercase"
                                />
                                <input
                                    placeholder="Ukuran (S/M/L/XL)"
                                    value={form.data.initial_variants[0]?.size ?? ''}
                                    onChange={(e) => {
                                        const next = [...form.data.initial_variants];
                                        next[0] = { ...next[0], size: e.target.value };
                                        form.setData('initial_variants', next);
                                    }}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                                <input
                                    placeholder="Warna (Black)"
                                    value={form.data.initial_variants[0]?.color ?? ''}
                                    onChange={(e) => {
                                        const next = [...form.data.initial_variants];
                                        next[0] = { ...next[0], color: e.target.value };
                                        form.setData('initial_variants', next);
                                    }}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                                <input
                                    type="number"
                                    min={0}
                                    placeholder="Stok awal"
                                    value={form.data.initial_variants[0]?.stock_on_hand ?? 0}
                                    onChange={(e) => {
                                        const next = [...form.data.initial_variants];
                                        next[0] = { ...next[0], stock_on_hand: Number(e.target.value) };
                                        form.setData('initial_variants', next);
                                    }}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="init-img-file" className="block text-xs uppercase">Upload Foto Utama (JPG/PNG/WebP, max 4MB)</label>
                                    <input
                                        id="init-img-file"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => form.setData('image_file', e.target.files?.[0] ?? null)}
                                        className="mt-1 w-full text-xs"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="init-img-url" className="block text-xs uppercase">Atau URL Foto (HTTPS)</label>
                                    <input
                                        id="init-img-url"
                                        type="url"
                                        value={form.data.image_url}
                                        onChange={(e) => form.setData('image_url', e.target.value)}
                                        placeholder="https://images.unsplash.com/..."
                                        className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="min-h-[46px] bg-[#191919] px-7 font-display text-xs font-semibold tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                    >
                        {form.processing ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan Produk' : 'Buat Produk'}
                    </button>
                </form>

                {isEdit && product && (
                    <>
                        <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-5">
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Varian Ukuran, Warna &amp; Penyesuaian Stok ({product.variants.length} SKU)
                            </h2>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                        <tr>
                                            <th className="px-3 py-2.5">SKU / Varian</th>
                                            <th className="px-3 py-2.5">Reservasi</th>
                                            <th className="px-3 py-2.5">Stok Fisik</th>
                                            <th className="px-3 py-2.5">Harga Override (Opsional)</th>
                                            <th className="px-3 py-2.5">Alasan Audit</th>
                                            <th className="px-3 py-2.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--gs-hairline)]">
                                        {product.variants.map((v) => (
                                            <tr key={v.id}>
                                                <td className="px-3 py-2.5">
                                                    <p className="font-medium">{v.sku}</p>
                                                    <p className="text-[11px] text-[var(--gs-muted)]">
                                                        {v.color} / {v.size} (Tersedia: {v.available_stock})
                                                    </p>
                                                </td>
                                                <td className="px-3 py-2.5 tabular-nums">{v.stock_reserved}</td>
                                                <td className="px-3 py-2.5">
                                                    <input
                                                        type="number"
                                                        min={v.stock_reserved}
                                                        value={stockDrafts[v.id]?.stock ?? String(v.stock_on_hand)}
                                                        onChange={(e) =>
                                                            setStockDrafts((prev) => ({
                                                                ...prev,
                                                                [v.id]: { ...prev[v.id], stock: e.target.value },
                                                            }))
                                                        }
                                                        aria-label={`Stok fisik ${v.sku}`}
                                                        className="min-h-[38px] w-20 border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 tabular-nums"
                                                    />
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        placeholder={formatIDR(product.base_price)}
                                                        value={stockDrafts[v.id]?.price ?? ''}
                                                        onChange={(e) =>
                                                            setStockDrafts((prev) => ({
                                                                ...prev,
                                                                [v.id]: { ...prev[v.id], price: e.target.value },
                                                            }))
                                                        }
                                                        aria-label={`Override harga ${v.sku}`}
                                                        className="min-h-[38px] w-28 border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 tabular-nums"
                                                    />
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <input
                                                        type="text"
                                                        value={stockDrafts[v.id]?.reason ?? ''}
                                                        onChange={(e) =>
                                                            setStockDrafts((prev) => ({
                                                                ...prev,
                                                                [v.id]: { ...prev[v.id], reason: e.target.value },
                                                            }))
                                                        }
                                                        aria-label={`Alasan penyesuaian ${v.sku}`}
                                                        className="min-h-[38px] w-44 border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2"
                                                    />
                                                </td>
                                                <td className="px-3 py-2.5 text-right">
                                                    <div className="inline-flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => adjustStock(v)}
                                                            className="min-h-[38px] bg-[#191919] px-3 text-[11px] text-[#F7F6F0] uppercase"
                                                        >
                                                            Update
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(`Hapus/nonaktifkan varian ${v.sku}?`)) {
                                                                    router.delete(`/admin/products/${product.id}/variants/${v.id}`, {
                                                                        preserveScroll: true,
                                                                    });
                                                                }
                                                            }}
                                                            className="min-h-[38px] border border-[var(--gs-sale)] px-2.5 text-[11px] text-[var(--gs-sale)] uppercase"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <form onSubmit={submitNewVariant} className="grid grid-cols-1 gap-3 border-t border-[var(--gs-border)] pt-5 sm:grid-cols-6">
                                <input
                                    required
                                    placeholder="SKU baru"
                                    value={newVariantForm.data.sku}
                                    onChange={(e) => newVariantForm.setData('sku', e.target.value.toUpperCase())}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs uppercase"
                                />
                                <input
                                    required
                                    placeholder="Size (S/M/L)"
                                    value={newVariantForm.data.size}
                                    onChange={(e) => newVariantForm.setData('size', e.target.value)}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                                <input
                                    required
                                    placeholder="Warna"
                                    value={newVariantForm.data.color}
                                    onChange={(e) => newVariantForm.setData('color', e.target.value)}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                                <input
                                    type="color"
                                    value={newVariantForm.data.color_hex}
                                    onChange={(e) => newVariantForm.setData('color_hex', e.target.value)}
                                    aria-label="Kode hex warna"
                                    className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-1"
                                />
                                <input
                                    type="number"
                                    min={0}
                                    required
                                    placeholder="Stok"
                                    value={newVariantForm.data.stock_on_hand}
                                    onChange={(e) => newVariantForm.setData('stock_on_hand', Number(e.target.value))}
                                    className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                />
                                <button
                                    type="submit"
                                    disabled={newVariantForm.processing}
                                    className="min-h-[42px] bg-[#191919] px-4 font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase"
                                >
                                    + Tambah Varian
                                </button>
                            </form>
                        </section>

                        <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-5">
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Galeri Foto Produk ({product.images.length})
                            </h2>

                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                {product.images.map((img) => (
                                    <div key={img.id} className="border border-[var(--gs-border)] bg-[var(--gs-bg)] p-2 text-xs">
                                        <div className="aspect-[4/5] overflow-hidden bg-[var(--gs-subtle)]">
                                            <img
                                                src={img.image_url}
                                                alt={img.alt_text}
                                                width={240}
                                                height={300}
                                                onError={handleImageFallback}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <p className="mt-2 truncate text-[11px]">{img.alt_text}</p>
                                        <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                                            {img.is_primary ? (
                                                <span className="bg-[#191919] px-1.5 py-0.5 text-[#F7F6F0] uppercase">Utama</span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/products/${product.id}/images/${img.id}/primary`,
                                                            {},
                                                            { preserveScroll: true },
                                                        )
                                                    }
                                                    className="underline"
                                                >
                                                    Jadikan Utama
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/products/${product.id}/images/${img.id}`, {
                                                        preserveScroll: true,
                                                    })
                                                }
                                                className="text-[var(--gs-sale)] underline"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <form onSubmit={submitNewImage} className="grid grid-cols-1 gap-3 border-t border-[var(--gs-border)] pt-5 sm:grid-cols-4">
                                <div>
                                    <label htmlFor="add-img-file" className="block text-[11px] uppercase">Upload File Foto</label>
                                    <input
                                        id="add-img-file"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => newImageForm.setData('image_file', e.target.files?.[0] ?? null)}
                                        className="mt-1 w-full text-xs"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="add-img-url" className="block text-[11px] uppercase">Atau URL Foto</label>
                                    <input
                                        id="add-img-url"
                                        type="url"
                                        value={newImageForm.data.image_url}
                                        onChange={(e) => newImageForm.setData('image_url', e.target.value)}
                                        placeholder="https://..."
                                        className="mt-1 min-h-[40px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2.5 text-xs"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="add-img-alt" className="block text-[11px] uppercase">Teks Alt Deskriptif</label>
                                    <input
                                        id="add-img-alt"
                                        required
                                        value={newImageForm.data.alt_text}
                                        onChange={(e) => newImageForm.setData('alt_text', e.target.value)}
                                        className="mt-1 min-h-[40px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2.5 text-xs"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <button
                                        type="submit"
                                        disabled={newImageForm.processing}
                                        className="min-h-[42px] w-full bg-[#191919] px-4 font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase"
                                    >
                                        + Tambah Foto
                                    </button>
                                </div>
                            </form>
                        </section>
                    </>
                )}
            </div>
        </AdminLayout>
    );
}
