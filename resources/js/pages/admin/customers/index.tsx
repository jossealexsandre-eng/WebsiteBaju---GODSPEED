import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateID } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface CustomerRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    status: string;
    orders_count: number;
    created_at: string;
}

export default function AdminCustomersPage({
    customers,
    filters,
}: {
    customers: { data: CustomerRow[]; total: number };
    filters: { q: string };
}) {
    const [q, setQ] = useState(filters.q);

    const search = (e: FormEvent) => {
        e.preventDefault();
        router.get('/admin/customers', { q: q.trim() || undefined }, { preserveState: true });
    };

    return (
        <AdminLayout
            title="Daftar Pelanggan"
            subtitle={`Total ${customers.total} akun pelanggan. Admin tidak memiliki akses ke kata sandi atau informasi kartu pembayaran.`}
        >
            <Head title="Pelanggan | Admin GodSpeed." />

            <form onSubmit={search} className="mb-6 flex gap-2 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-4">
                <label htmlFor="cust-q" className="sr-only">Cari pelanggan</label>
                <input
                    id="cust-q"
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Cari nama atau email pelanggan..."
                    className="min-h-[42px] flex-1 border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                />
                <button type="submit" className="min-h-[42px] bg-[#191919] px-5 font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase">
                    Cari
                </button>
            </form>

            <div className="overflow-x-auto border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                        <tr>
                            <th className="px-4 py-3">Pelanggan</th>
                            <th className="px-4 py-3">Telepon</th>
                            <th className="px-4 py-3 text-center">Pesanan</th>
                            <th className="px-4 py-3">Terdaftar</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--gs-hairline)]">
                        {customers.data.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-10 text-center text-[var(--gs-muted)]">
                                    Belum ada pelanggan terdaftar.
                                </td>
                            </tr>
                        ) : (
                            customers.data.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium">{c.name}</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">{c.email}</p>
                                    </td>
                                    <td className="px-4 py-3">{c.phone ?? '-'}</td>
                                    <td className="px-4 py-3 text-center tabular-nums">{c.orders_count}</td>
                                    <td className="px-4 py-3">{formatDateID(c.created_at)}</td>
                                    <td className="px-4 py-3 uppercase">{c.status}</td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (window.confirm(`Ubah status akun ${c.email}?`)) {
                                                    router.patch(`/admin/customers/${c.id}/toggle-status`, {}, { preserveScroll: true });
                                                }
                                            }}
                                            className="underline underline-offset-4"
                                        >
                                            {c.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
