import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface AdminOrdersIndexProps {
    orders: {
        data: OrderData[];
        total: number;
        last_page: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: { q: string; status: string };
    statusOptions: { value: string; label: string }[];
}

export default function AdminOrdersIndexPage({ orders, filters, statusOptions }: AdminOrdersIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [status, setStatus] = useState(filters.status);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get('/admin/orders', { q: q.trim() || undefined, status: status || undefined }, { preserveState: true });
    };

    return (
        <AdminLayout
            title="Manajemen Pesanan"
            subtitle={`Total ${orders.total} pesanan. Cari berdasarkan nomor order, invoice DOKU, atau nama/email pelanggan.`}
        >
            <Head title="Kelola Pesanan | Admin GodSpeed." />

            <form onSubmit={handleSearch} className="mb-6 grid grid-cols-1 gap-3 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-4 sm:grid-cols-12">
                <div className="sm:col-span-6">
                    <label htmlFor="ord-search" className="sr-only">Cari pesanan</label>
                    <input
                        id="ord-search"
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Nomor order (GS-...), invoice, nama/email pelanggan..."
                        className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                    />
                </div>
                <div className="sm:col-span-4">
                    <label htmlFor="ord-status" className="sr-only">Filter status</label>
                    <select
                        id="ord-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                    >
                        <option value="">Semua Status</option>
                        {statusOptions.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                    </select>
                </div>
                <div className="sm:col-span-2">
                    <button type="submit" className="min-h-[42px] w-full bg-[#191919] font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase">
                        Filter
                    </button>
                </div>
            </form>

            <div className="overflow-x-auto border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--gs-border)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                        <tr>
                            <th className="px-4 py-3">Order &amp; Waktu</th>
                            <th className="px-4 py-3">Pelanggan</th>
                            <th className="px-4 py-3">Pembayaran</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Total</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--gs-hairline)]">
                        {orders.data.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-[var(--gs-muted)]">
                                    Belum ada pesanan yang cocok dengan pencarian Anda.
                                </td>
                            </tr>
                        ) : (
                            orders.data.map((order) => (
                                <tr key={order.id} className="hover:bg-[var(--gs-bg)]">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/orders/${order.order_number}`} className="font-display font-semibold hover:underline">
                                            {order.order_number}
                                        </Link>
                                        <p className="text-[11px] text-[var(--gs-muted)]">{formatDateTimeID(order.placed_at)}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p>{order.user?.name}</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">{order.user?.email}</p>
                                    </td>
                                    <td className="px-4 py-3 text-[11px]">
                                        <p>{order.latest_payment?.invoice_number ?? '-'}</p>
                                        <p className="text-[var(--gs-muted)]">{order.latest_payment?.channel ?? order.latest_payment?.status ?? 'Belum dibuat'}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-block border px-2 py-0.5 text-[11px] uppercase ${orderStatusBadgeClass(order.status)}`}>
                                            {order.status_label}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                                        {formatIDR(order.grand_total)}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Link href={`/admin/orders/${order.order_number}`} className="underline underline-offset-4">
                                            Kelola
                                        </Link>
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
