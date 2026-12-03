import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID, formatIDR } from '@/lib/format';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface PromotionRow {
    id: number;
    name: string;
    kind: 'flash' | 'sale';
    banner_text: string | null;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    priority: number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    usage_cap: number | null;
    usage_count: number;
    product_ids: number[];
    is_currently_live: boolean;
}

interface AdminPromotionsProps {
    promotions: PromotionRow[];
    products: { id: number; name: string; base_price: number }[];
}

function toDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPromotionsPage({ promotions, products }: AdminPromotionsProps) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const form = useForm({
        name: '',
        kind: 'flash' as 'flash' | 'sale',
        banner_text: '',
        discount_type: 'percent' as 'percent' | 'fixed',
        discount_value: 15,
        priority: 10,
        starts_at: toDatetimeLocal(new Date().toISOString()),
        ends_at: toDatetimeLocal(new Date(Date.now() + 3 * 86400000).toISOString()),
        is_active: true as boolean,
        usage_cap: '' as string | number,
        product_ids: [] as number[],
    });

    const toggleProduct = (id: number) => {
        const has = form.data.product_ids.includes(id);
        form.setData(
            'product_ids',
            has ? form.data.product_ids.filter((x) => x !== id) : [...form.data.product_ids, id],
        );
    };

    const startEdit = (p: PromotionRow) => {
        setEditingId(p.id);
        form.setData({
            name: p.name,
            kind: p.kind,
            banner_text: p.banner_text ?? '',
            discount_type: p.discount_type,
            discount_value: p.discount_value,
            priority: p.priority,
            starts_at: toDatetimeLocal(p.starts_at),
            ends_at: toDatetimeLocal(p.ends_at),
            is_active: p.is_active,
            usage_cap: p.usage_cap ?? '',
            product_ids: p.product_ids,
        });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const payload = (d: typeof form.data) => ({
            ...d,
            usage_cap: d.usage_cap === '' ? null : Number(d.usage_cap),
        });

        if (editingId) {
            form.transform(payload);
            form.patch(`/admin/promotions/${editingId}`, {
                onSuccess: () => {
                    setEditingId(null);
                    form.reset();
                },
            });
        } else {
            form.transform(payload);
            form.post('/admin/promotions', { onSuccess: () => form.reset() });
        }
    };

    return (
        <AdminLayout
            title="Flash Sale & Promosi"
            subtitle="Semua jadwal promo dievaluasi oleh server (Asia/Jakarta). Diskon tidak ditumpuk pada item yang sama."
        >
            <Head title="Promosi & Flash Sale | Admin GodSpeed." />

            <div className="space-y-8">
                <form onSubmit={handleSubmit} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                        {editingId ? 'Edit Promosi' : 'Buat Promo / Flash Sale Baru'}
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="promo-name" className="block text-xs uppercase">Nama Promo</label>
                            <input id="promo-name" required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor="promo-kind" className="block text-xs uppercase">Jenis</label>
                            <select id="promo-kind" value={form.data.kind} onChange={(e) => form.setData('kind', e.target.value as 'flash' | 'sale')} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs">
                                <option value="flash">Flash Sale (dengan countdown Home)</option>
                                <option value="sale">Sale Reguler</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="promo-banner" className="block text-xs uppercase">Teks Banner Singkat</label>
                            <input id="promo-banner" value={form.data.banner_text} onChange={(e) => form.setData('banner_text', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor="promo-dtype" className="block text-xs uppercase">Tipe Diskon</label>
                            <select id="promo-dtype" value={form.data.discount_type} onChange={(e) => form.setData('discount_type', e.target.value as 'percent' | 'fixed')} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs">
                                <option value="percent">Persentase (%)</option>
                                <option value="fixed">Nominal Tetap (IDR)</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="promo-val" className="block text-xs uppercase">Nilai Diskon</label>
                            <input id="promo-val" type="number" min={1} required value={form.data.discount_value} onChange={(e) => form.setData('discount_value', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs tabular-nums" />
                        </div>
                        <div>
                            <label htmlFor="promo-cap" className="block text-xs uppercase">Batas Kuota (Opsional)</label>
                            <input id="promo-cap" type="number" min={1} value={form.data.usage_cap} onChange={(e) => form.setData('usage_cap', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor="promo-start" className="block text-xs uppercase">Mulai</label>
                            <input id="promo-start" type="datetime-local" required value={form.data.starts_at} onChange={(e) => form.setData('starts_at', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor="promo-end" className="block text-xs uppercase">Berakhir</label>
                            <input id="promo-end" type="datetime-local" required value={form.data.ends_at} onChange={(e) => form.setData('ends_at', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div className="flex items-end">
                            <label className="flex min-h-[42px] items-center gap-2 text-xs">
                                <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="h-4 w-4 accent-[#191919]" />
                                <span>Status Aktif</span>
                            </label>
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase">Pilih Produk dalam Promo ({form.data.product_ids.length} dipilih)</p>
                        {form.errors.product_ids && <p className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.product_ids}</p>}
                        <div className="mt-2 grid max-h-48 grid-cols-1 gap-2 overflow-y-auto border border-[var(--gs-border)] bg-[var(--gs-bg)] p-3 sm:grid-cols-2 lg:grid-cols-3">
                            {products.map((prod) => (
                                <label key={prod.id} className="flex items-center gap-2 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={form.data.product_ids.includes(prod.id)}
                                        onChange={() => toggleProduct(prod.id)}
                                        className="h-4 w-4 accent-[#191919]"
                                    />
                                    <span className="truncate">{prod.name} ({formatIDR(prod.base_price)})</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button type="submit" disabled={form.processing} className="min-h-[44px] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase">
                            {editingId ? 'Simpan Perubahan' : 'Buat Promosi'}
                        </button>
                        {editingId && (
                            <button type="button" onClick={() => { setEditingId(null); form.reset(); }} className="min-h-[44px] border border-[var(--gs-border)] px-4 text-xs uppercase">
                                Batal
                            </button>
                        )}
                    </div>
                </form>

                <div className="overflow-x-auto border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                            <tr>
                                <th className="px-4 py-3">Promosi</th>
                                <th className="px-4 py-3">Diskon</th>
                                <th className="px-4 py-3">Periode Server</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--gs-hairline)]">
                            {promotions.map((p) => (
                                <tr key={p.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold uppercase">{p.name}</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">{p.kind} | {p.product_ids.length} produk</p>
                                    </td>
                                    <td className="px-4 py-3 font-medium tabular-nums">
                                        {p.discount_type === 'percent' ? `${p.discount_value}%` : formatIDR(p.discount_value)}
                                    </td>
                                    <td className="px-4 py-3 text-[11px] text-[var(--gs-muted)]">
                                        <p>{formatDateTimeID(p.starts_at)}</p>
                                        <p>s/d {formatDateTimeID(p.ends_at)}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`border px-2 py-0.5 text-[11px] uppercase ${p.is_currently_live ? 'border-[#27533B] text-[#27533B]' : 'border-[var(--gs-border)] text-[var(--gs-muted)]'}`}>
                                            {p.is_currently_live ? 'Live' : p.is_active ? 'Terjadwal / Selesai' : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex gap-3">
                                            <button type="button" onClick={() => startEdit(p)} className="underline">Edit</button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus promosi ${p.name}?`)) {
                                                        router.delete(`/admin/promotions/${p.id}`);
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
