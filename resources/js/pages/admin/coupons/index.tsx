import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID, formatIDR } from '@/lib/format';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface CouponRow {
    id: number;
    code: string;
    description: string | null;
    type: 'percent' | 'fixed';
    amount: number;
    min_spend: number;
    max_discount: number | null;
    usage_limit: number | null;
    per_user_limit: number;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    redemptions_count: number;
}

export default function AdminCouponsPage({ coupons }: { coupons: CouponRow[] }) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const form = useForm({
        code: '',
        description: '',
        type: 'percent' as 'percent' | 'fixed',
        amount: 10,
        min_spend: 300000,
        max_discount: 100000 as number | '',
        usage_limit: 100 as number | '',
        per_user_limit: 1,
        is_active: true as boolean,
    });

    const startEdit = (c: CouponRow) => {
        setEditingId(c.id);
        form.setData({
            code: c.code,
            description: c.description ?? '',
            type: c.type,
            amount: c.amount,
            min_spend: c.min_spend,
            max_discount: c.max_discount ?? '',
            usage_limit: c.usage_limit ?? '',
            per_user_limit: c.per_user_limit,
            is_active: c.is_active,
        });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            ...d,
            max_discount: d.max_discount === '' ? null : Number(d.max_discount),
            usage_limit: d.usage_limit === '' ? null : Number(d.usage_limit),
        }));

        if (editingId) {
            form.patch(`/admin/coupons/${editingId}`, {
                onSuccess: () => {
                    setEditingId(null);
                    form.reset();
                },
            });
        } else {
            form.post('/admin/coupons', { onSuccess: () => form.reset() });
        }
    };

    return (
        <AdminLayout
            title="Kupon Diskon"
            subtitle="Kupon divalidasi di server dan hanya berlaku pada item harga normal (tidak menumpuk dengan flash sale)."
        >
            <Head title="Kupon | Admin GodSpeed." />

            <div className="space-y-8">
                <form onSubmit={handleSubmit} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                        {editingId ? 'Edit Kupon' : 'Tambah Kupon Baru'}
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="cpn-code" className="block text-xs uppercase">Kode Unik</label>
                            <input id="cpn-code" required value={form.data.code} onChange={(e) => form.setData('code', e.target.value.toUpperCase())} placeholder="GSNEW15" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs uppercase" />
                            {form.errors.code && <p className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.code}</p>}
                        </div>
                        <div>
                            <label htmlFor="cpn-type" className="block text-xs uppercase">Tipe</label>
                            <select id="cpn-type" value={form.data.type} onChange={(e) => form.setData('type', e.target.value as 'percent' | 'fixed')} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs">
                                <option value="percent">Persen (%)</option>
                                <option value="fixed">Fixed (IDR)</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="cpn-amt" className="block text-xs uppercase">Nilai Potongan</label>
                            <input id="cpn-amt" type="number" min={1} required value={form.data.amount} onChange={(e) => form.setData('amount', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs tabular-nums" />
                        </div>
                        <div>
                            <label htmlFor="cpn-min" className="block text-xs uppercase">Min. Belanja (IDR)</label>
                            <input id="cpn-min" type="number" min={0} required value={form.data.min_spend} onChange={(e) => form.setData('min_spend', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs tabular-nums" />
                        </div>
                        <div>
                            <label htmlFor="cpn-max" className="block text-xs uppercase">Maks. Diskon (IDR)</label>
                            <input id="cpn-max" type="number" min={0} value={form.data.max_discount} onChange={(e) => form.setData('max_discount', e.target.value === '' ? '' : Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs tabular-nums" />
                        </div>
                        <div>
                            <label htmlFor="cpn-limit" className="block text-xs uppercase">Batas Total / Per User</label>
                            <div className="mt-1 grid grid-cols-2 gap-2">
                                <input id="cpn-limit" type="number" min={1} placeholder="Total" value={form.data.usage_limit} onChange={(e) => form.setData('usage_limit', e.target.value === '' ? '' : Number(e.target.value))} className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 text-xs" />
                                <input type="number" min={1} required placeholder="Per user" value={form.data.per_user_limit} onChange={(e) => form.setData('per_user_limit', Number(e.target.value))} className="min-h-[42px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-2 text-xs" />
                            </div>
                        </div>
                        <div className="sm:col-span-2">
                            <label htmlFor="cpn-desc" className="block text-xs uppercase">Deskripsi</label>
                            <input id="cpn-desc" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div className="flex items-end">
                            <label className="flex min-h-[42px] items-center gap-2 text-xs">
                                <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="h-4 w-4 accent-[#191919]" />
                                <span>Aktif</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button type="submit" disabled={form.processing} className="min-h-[44px] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase">
                            {editingId ? 'Simpan Perubahan' : 'Buat Kupon'}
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
                                <th className="px-4 py-3">Kode</th>
                                <th className="px-4 py-3">Potongan</th>
                                <th className="px-4 py-3">Min. Belanja</th>
                                <th className="px-4 py-3 text-center">Terpakai</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--gs-hairline)]">
                            {coupons.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-display font-semibold">{c.code}</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">{c.description}</p>
                                    </td>
                                    <td className="px-4 py-3 tabular-nums">
                                        {c.type === 'percent' ? `${c.amount}%` : formatIDR(c.amount)}
                                        {c.max_discount ? ` (maks ${formatIDR(c.max_discount)})` : ''}
                                    </td>
                                    <td className="px-4 py-3 tabular-nums">{formatIDR(c.min_spend)}</td>
                                    <td className="px-4 py-3 text-center tabular-nums">
                                        {c.redemptions_count} / {c.usage_limit ?? '∞'}
                                    </td>
                                    <td className="px-4 py-3">
                                        {c.is_active ? 'Aktif' : 'Nonaktif'}
                                        {c.ends_at && <p className="text-[11px] text-[var(--gs-muted)]">s/d {formatDateTimeID(c.ends_at)}</p>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex gap-3">
                                            <button type="button" onClick={() => startEdit(c)} className="underline">Edit</button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus/nonaktifkan kupon ${c.code}?`)) {
                                                        router.delete(`/admin/coupons/${c.id}`);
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
