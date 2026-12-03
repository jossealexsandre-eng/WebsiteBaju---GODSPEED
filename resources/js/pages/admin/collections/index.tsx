import { AdminLayout } from '@/layouts/AdminLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface CollectionRow {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    banner_image: string | null;
    sort_order: number;
    is_active: boolean;
    products_count: number;
}

export default function AdminCollectionsPage({ collections }: { collections: CollectionRow[] }) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const form = useForm({
        name: '',
        slug: '',
        description: '',
        banner_image: '',
        sort_order: collections.length + 1,
        is_active: true as boolean,
    });

    const startEdit = (col: CollectionRow) => {
        setEditingId(col.id);
        form.setData({
            name: col.name,
            slug: col.slug,
            description: col.description ?? '',
            banner_image: col.banner_image ?? '',
            sort_order: col.sort_order,
            is_active: col.is_active,
        });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editingId) {
            form.patch(`/admin/collections/${editingId}`, {
                onSuccess: () => {
                    setEditingId(null);
                    form.reset();
                },
            });
        } else {
            form.post('/admin/collections', { onSuccess: () => form.reset() });
        }
    };

    return (
        <AdminLayout title="Koleksi Editorial" subtitle="Kelola kurasi seperti New Season, Essentials, Archive Edit, dan Sale.">
            <Head title="Koleksi | Admin GodSpeed." />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form onSubmit={handleSubmit} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 space-y-4 lg:col-span-4 h-fit">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                        {editingId ? 'Edit Koleksi' : 'Tambah Koleksi'}
                    </h2>
                    <div>
                        <label htmlFor="col-name" className="block text-xs uppercase">Nama Koleksi</label>
                        <input id="col-name" required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                    </div>
                    <div>
                        <label htmlFor="col-slug" className="block text-xs uppercase">Slug</label>
                        <input id="col-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} placeholder="otomatis" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                    </div>
                    <div>
                        <label htmlFor="col-desc" className="block text-xs uppercase">Deskripsi</label>
                        <textarea id="col-desc" rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-2.5 text-xs" />
                    </div>
                    <div>
                        <label htmlFor="col-img" className="block text-xs uppercase">URL Banner (Opsional)</label>
                        <input id="col-img" type="url" value={form.data.banner_image} onChange={(e) => form.setData('banner_image', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <div className="w-24">
                            <label htmlFor="col-sort" className="block text-xs uppercase">Urutan</label>
                            <input id="col-sort" type="number" min={0} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', Number(e.target.value))} className="mt-1 min-h-[40px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 text-xs" />
                        </div>
                        <label className="mt-4 flex items-center gap-2 text-xs">
                            <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="h-4 w-4 accent-[#191919]" />
                            <span>Aktif</span>
                        </label>
                    </div>
                    <div className="flex gap-2">
                        <button type="submit" disabled={form.processing} className="min-h-[42px] flex-1 bg-[#191919] font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase">
                            {editingId ? 'Simpan' : 'Tambah'}
                        </button>
                        {editingId && (
                            <button type="button" onClick={() => { setEditingId(null); form.reset(); }} className="min-h-[42px] border border-[var(--gs-border)] px-3 text-xs uppercase">
                                Batal
                            </button>
                        )}
                    </div>
                </form>

                <div className="overflow-x-auto border border-[var(--gs-border)] bg-[var(--gs-surface)] lg:col-span-8">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                            <tr>
                                <th className="px-4 py-3">Koleksi</th>
                                <th className="px-4 py-3 text-center">Produk</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--gs-hairline)]">
                            {collections.map((col) => (
                                <tr key={col.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold uppercase">{col.name}</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">/collections/{col.slug}</p>
                                    </td>
                                    <td className="px-4 py-3 text-center tabular-nums">{col.products_count}</td>
                                    <td className="px-4 py-3">{col.is_active ? 'Aktif' : 'Nonaktif'}</td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex gap-3">
                                            <button type="button" onClick={() => startEdit(col)} className="underline">Edit</button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus koleksi ${col.name}?`)) {
                                                        router.delete(`/admin/collections/${col.id}`);
                                                    }
                                                }}
                                                className="text-[var(--gs-sale)] underline"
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
            </div>
        </AdminLayout>
    );
}
