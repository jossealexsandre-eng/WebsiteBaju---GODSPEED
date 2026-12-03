import { AccountLayout } from '@/layouts/AccountLayout';
import { AddressData } from '@/types/godspeed';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface AddressesPageProps {
    addresses: AddressData[];
}

export default function AccountAddressesPage({ addresses }: AddressesPageProps) {
    const [showForm, setShowForm] = useState(addresses.length === 0);

    const form = useForm({
        label: 'Rumah',
        recipient_name: '',
        phone: '',
        province: '',
        city: '',
        district: '',
        postal_code: '',
        detail: '',
        is_default: addresses.length === 0,
    });

    const handleCreate = (e: FormEvent) => {
        e.preventDefault();
        form.post('/account/addresses', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setShowForm(false);
            },
        });
    };

    const setAsDefault = (addr: AddressData) => {
        router.patch(
            `/account/addresses/${addr.id}`,
            { ...addr, is_default: true },
            { preserveScroll: true },
        );
    };

    const deleteAddress = (id: number) => {
        router.delete(`/account/addresses/${id}`, { preserveScroll: true });
    };

    return (
        <AccountLayout title="Alamat Pengiriman">
            <Head title="Alamat Pengiriman | GodSpeed." />

            <div className="space-y-6">
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => setShowForm((v) => !v)}
                        className="min-h-[44px] bg-[#191919] px-5 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                    >
                        {showForm ? 'Tutup Form' : 'Tambah Alamat Baru'}
                    </button>
                </div>

                {showForm && (
                    <form onSubmit={handleCreate} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Alamat Baru</h2>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="addr-label" className="block text-xs uppercase">Label (Rumah / Kantor)</label>
                                <input id="addr-label" required value={form.data.label} onChange={(e) => form.setData('label', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-name" className="block text-xs uppercase">Nama Penerima</label>
                                <input id="addr-name" required value={form.data.recipient_name} onChange={(e) => form.setData('recipient_name', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-phone" className="block text-xs uppercase">Nomor HP</label>
                                <input id="addr-phone" required value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-province" className="block text-xs uppercase">Provinsi</label>
                                <input id="addr-province" required value={form.data.province} onChange={(e) => form.setData('province', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-city" className="block text-xs uppercase">Kota / Kabupaten</label>
                                <input id="addr-city" required value={form.data.city} onChange={(e) => form.setData('city', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-district" className="block text-xs uppercase">Kecamatan</label>
                                <input id="addr-district" required value={form.data.district} onChange={(e) => form.setData('district', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div>
                                <label htmlFor="addr-postal" className="block text-xs uppercase">Kode Pos</label>
                                <input id="addr-postal" required value={form.data.postal_code} onChange={(e) => form.setData('postal_code', e.target.value)} className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm" />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="addr-detail" className="block text-xs uppercase">Alamat Lengkap</label>
                                <textarea id="addr-detail" rows={3} required value={form.data.detail} onChange={(e) => form.setData('detail', e.target.value)} className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-3 text-sm" />
                            </div>
                        </div>

                        <label className="flex min-h-[44px] items-center gap-2 text-xs">
                            <input type="checkbox" checked={form.data.is_default} onChange={(e) => form.setData('is_default', e.target.checked)} className="h-4 w-4 accent-[#191919]" />
                            <span>Jadikan alamat pengiriman utama</span>
                        </label>

                        <button type="submit" disabled={form.processing} className="min-h-[46px] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase">
                            Simpan Alamat
                        </button>
                    </form>
                )}

                {addresses.length === 0 ? (
                    <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-10 text-center text-xs text-[var(--gs-muted)]">
                        Belum ada alamat pengiriman yang tersimpan.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {addresses.map((addr) => (
                            <div key={addr.id} className="flex flex-col justify-between border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="font-display font-semibold uppercase">{addr.label}</p>
                                        {addr.is_default && (
                                            <span className="bg-[#191919] px-2 py-0.5 text-[10px] tracking-[0.12em] text-[#F7F6F0] uppercase">
                                                Utama
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-2 font-medium text-[#191919]">{addr.recipient_name} ({addr.phone})</p>
                                    <p className="mt-1 text-[var(--gs-muted)]">{addr.detail}</p>
                                    <p className="text-[var(--gs-muted)]">
                                        Kec. {addr.district}, {addr.city}, {addr.province} {addr.postal_code}
                                    </p>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-3 border-t border-[var(--gs-hairline)] pt-3">
                                    {!addr.is_default && (
                                        <button type="button" onClick={() => setAsDefault(addr)} className="min-h-[38px] underline underline-offset-4">
                                            Jadikan Utama
                                        </button>
                                    )}
                                    <button type="button" onClick={() => deleteAddress(addr.id)} className="min-h-[38px] text-[var(--gs-sale)] underline underline-offset-4">
                                        Hapus
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AccountLayout>
    );
}
