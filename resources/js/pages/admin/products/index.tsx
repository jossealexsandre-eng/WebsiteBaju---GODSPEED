import { AdminLayout } from '@/layouts/AdminLayout';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface AdminProductRow {
    id: number;
    name: string;
    slug: string;
    category_name: string | null;
    base_price: number;
    status: string;
    is_featured: boolean;
    is_new: boolean;
    label: string | null;
    variants_count: number;
    total_available_stock: number;
    image_url: string;
}

interface AdminProductsIndexProps {
    products: {
        data: AdminProductRow[];
        total: number;
        last_page: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    categories: { id: number; name: string }[];
    filters: { q: string; status: string; category_id: string };
}

export default function AdminProductsIndexPage({ products, categories, filters }: AdminProductsIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [status, setStatus] = useState(filters.status);
    const [categoryId, setCategoryId] = useState(filters.category_id);

    const handleFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/products',
            {
                q: q.trim() || undefined,
                status: status || undefined,
                category_id: categoryId || undefined,
            },
            { preserveState: true },
        );
    };

    const handleArchive = (product: AdminProductRow) => {
        if (!window.confirm(`Arsipkan produk "${product.name}"? Produk tidak akan tampil di toko publik.`)) {
            return;
        }
        router.delete(`/admin/products/${product.id}`, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Produk & Inventaris"
            subtitle={`Total ${products.total} produk terdaftar. Admin dapat menambah baju, varian ukuran/warna, harga, dan stok tanpa mengubah source code.`}
            actions={
                <Link
                    href="/admin/products/create"
                    className="inline-flex min-h-[44px] items-center bg-[#191919] px-5 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                >
                    + Tambah Produk
                </Link>
            }
        >
            <Head title="Kelola Produk | Admin GodSpeed." />

            <form onSubmit={handleFilter} className="mb-6 grid grid-cols-1 gap-3 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                    <label htmlFor="admin-prod-q" className="sr-only">Cari produk</label>
                    <input
                        id="admin-prod-q"
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Cari nama produk atau slug..."
                        className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                    />
                </div>
                <div className="sm:col-span-3">
                    <label htmlFor="admin-prod-cat" className="sr-only">Kategori</label>
                    <select
                        id="admin-prod-cat"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                    >
                        <option value="">Semua Kategori</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="admin-prod-status" className="sr-only">Status</label>
                    <select
                        id="admin-prod-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                    >
                        <option value="">Semua Status</option>
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>
                <div className="sm:col-span-2">
                    <button
                        type="submit"
                        className="min-h-[42px] w-full bg-[#191919] font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase"
                    >
                        Filter
                    </button>
                </div>
            </form>

            <div className="overflow-x-auto border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                        <tr>
                            <th className="px-4 py-3">Produk</th>
                            <th className="px-4 py-3">Kategori</th>
                            <th className="px-4 py-3 text-right">Harga Dasar</th>
                            <th className="px-4 py-3 text-center">Varian / Stok</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--gs-hairline)]">
                        {products.data.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-10 text-center text-[var(--gs-muted)]">
                                    Tidak ada produk ditemukan.
                                </td>
                            </tr>
                        ) : (
                            products.data.map((p) => (
                                <tr key={p.id} className="hover:bg-[var(--gs-bg)]">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <img
                                                src={p.image_url}
                                                alt={p.name}
                                                width={44}
                                                height={55}
                                                onError={handleImageFallback}
                                                className="h-14 w-11 shrink-0 border border-[var(--gs-border)] object-cover"
                                            />
                                            <div className="min-w-0">
                                                <Link
                                                    href={`/admin/products/${p.id}/edit`}
                                                    className="font-display font-semibold uppercase hover:underline"
                                                >
                                                    {p.name}
                                                </Link>
                                                <p className="text-[11px] text-[var(--gs-muted)]">/{p.slug}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">{p.category_name ?? '-'}</td>
                                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                                        {formatIDR(p.base_price)}
                                    </td>
                                    <td className="px-4 py-3 text-center tabular-nums">
                                        <p>{p.variants_count} SKU</p>
                                        <p className={p.total_available_stock <= 5 ? 'font-semibold text-[var(--gs-sale)]' : 'text-[var(--gs-muted)]'}>
                                            {p.total_available_stock} unit tersedia
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 py-0.5 text-[11px] uppercase">
                                            {p.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex items-center gap-3">
                                            <Link
                                                href={`/admin/products/${p.id}/edit`}
                                                className="font-medium underline underline-offset-4"
                                            >
                                                Edit
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => handleArchive(p)}
                                                className="text-[var(--gs-sale)] underline underline-offset-4"
                                            >
                                                Arsipkan
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {products.last_page > 1 && (
                <div className="mt-6 flex flex-wrap justify-center gap-1.5">
                    {products.links.map((link, idx) =>
                        link.url ? (
                            <Link
                                key={idx}
                                href={link.url}
                                className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center border px-3 text-xs ${
                                    link.active ? 'border-[#191919] bg-[#191919] text-[#F7F6F0]' : 'border-[var(--gs-border)] bg-[var(--gs-surface)]'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ) : null,
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
