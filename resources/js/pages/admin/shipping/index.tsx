import { AdminLayout } from '@/layouts/AdminLayout';
import { formatIDR } from '@/lib/format';
import { ShippingZoneData } from '@/types/godspeed';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

export default function AdminShippingPage({ zones }: { zones: ShippingZoneData[] }) {
    const zoneForm = useForm({ name: '', regions: '', is_active: true });
    const rateForm = useForm({
        shipping_zone_id: zones[0]?.id ?? 0,
        name: '',
        amount: 20000,
        estimated_days_min: 1,
        estimated_days_max: 3,
        is_active: true,
    });

    const addZone = (e: FormEvent) => {
        e.preventDefault();
        zoneForm.post('/admin/shipping/zones', { onSuccess: () => zoneForm.reset() });
    };

    const addRate = (e: FormEvent) => {
        e.preventDefault();
        rateForm.post('/admin/shipping/rates', { onSuccess: () => rateForm.reset('name') });
    };

    return (
        <AdminLayout
            title="Zona & Tarif Ongkir Manual"
            subtitle="Tarif pengiriman MVP dikelola manual per zona. Tidak mengklaim koneksi API kurir real-time."
        >
            <Head title="Ongkir Manual | Admin GodSpeed." />

            <div className="space-y-8">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <form onSubmit={addZone} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 space-y-3">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Tambah Zona</h2>
                        <div>
                            <label htmlFor="zn-name" className="block text-xs uppercase">Nama Zona</label>
                            <input id="zn-name" required value={zoneForm.data.name} onChange={(e) => zoneForm.setData('name', e.target.value)} placeholder="Contoh: Sumatera Utara" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor="zn-reg" className="block text-xs uppercase">Daftar Wilayah (pisahkan koma)</label>
                            <input id="zn-reg" required value={zoneForm.data.regions} onChange={(e) => zoneForm.setData('regions', e.target.value)} placeholder="Medan, Deli Serdang, Binjai" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <button type="submit" disabled={zoneForm.processing} className="min-h-[42px] bg-[#191919] px-5 font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase">
                            Tambah Zona
                        </button>
                    </form>

                    <form onSubmit={addRate} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 space-y-3">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Tambah Tarif Layanan</h2>
                        <div>
                            <label htmlFor="rt-zone" className="block text-xs uppercase">Zona</label>
                            <select id="rt-zone" value={rateForm.data.shipping_zone_id} onChange={(e) => rateForm.setData('shipping_zone_id', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs">
                                {zones.map((z) => (
                                    <option key={z.id} value={z.id}>{z.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="rt-name" className="block text-xs uppercase">Nama Layanan</label>
                                <input id="rt-name" required value={rateForm.data.name} onChange={(e) => rateForm.setData('name', e.target.value)} placeholder="Reguler" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                            </div>
                            <div>
                                <label htmlFor="rt-amt" className="block text-xs uppercase">Tarif (IDR)</label>
                                <input id="rt-amt" type="number" min={0} required value={rateForm.data.amount} onChange={(e) => rateForm.setData('amount', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs tabular-nums" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="rt-min" className="block text-xs uppercase">Estimasi Min (Hari)</label>
                                <input id="rt-min" type="number" min={1} value={rateForm.data.estimated_days_min} onChange={(e) => rateForm.setData('estimated_days_min', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                            </div>
                            <div>
                                <label htmlFor="rt-max" className="block text-xs uppercase">Estimasi Max (Hari)</label>
                                <input id="rt-max" type="number" min={1} value={rateForm.data.estimated_days_max} onChange={(e) => rateForm.setData('estimated_days_max', Number(e.target.value))} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                            </div>
                        </div>
                        <button type="submit" disabled={rateForm.processing} className="min-h-[42px] bg-[#191919] px-5 font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase">
                            Tambah Tarif
                        </button>
                    </form>
                </div>

                <div className="space-y-4">
                    {zones.map((zone) => (
                        <section key={zone.id} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--gs-hairline)] pb-3">
                                <h3 className="font-display text-sm font-semibold uppercase">{zone.name}</h3>
                                <p className="text-xs text-[var(--gs-muted)]">{zone.regions_json.join(', ')}</p>
                            </div>
                            <ul className="mt-3 divide-y divide-[var(--gs-hairline)] text-xs">
                                {zone.rates.map((rate) => (
                                    <li key={rate.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                                        <span>
                                            <strong>{rate.name}</strong> ({rate.estimated_days_min}-{rate.estimated_days_max} hari)
                                        </span>
                                        <div className="flex items-center gap-4">
                                            <span className="font-semibold tabular-nums">{formatIDR(rate.amount)}</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus tarif ${rate.name}?`)) {
                                                        router.delete(`/admin/shipping/rates/${rate.id}`);
                                                    }
                                                }}
                                                className="text-[var(--gs-sale)] underline"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}
