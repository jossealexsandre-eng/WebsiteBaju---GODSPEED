import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateID, formatIDR } from '@/lib/format';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface AdminReportsProps {
    filters: { from: string; to: string };
    summary: {
        paid_revenue: number;
        paid_order_count: number;
        average_order_value: number;
        pending_unverified_total: number;
    };
    dailySales: { sale_date: string; order_count: number; revenue: number }[];
    topItems: { name: string; sku: string; total_qty: number; total_sales: number }[];
    lowStock: {
        id: number;
        sku: string;
        product_id: number;
        product_name: string;
        size: string;
        color: string;
        stock_on_hand: number;
        stock_reserved: number;
        available_stock: number;
    }[];
}

export default function AdminReportsPage({ filters, summary, dailySales, topItems, lowStock }: AdminReportsProps) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const applyRange = (e: FormEvent) => {
        e.preventDefault();
        router.get('/admin/reports', { from, to }, { preserveState: true });
    };

    return (
        <AdminLayout
            title="Laporan Penjualan"
            subtitle="Hanya pesanan dengan pembayaran terkonfirmasi (paid / processing / shipped / delivered) yang dihitung sebagai omzet."
        >
            <Head title="Laporan | Admin GodSpeed." />

            <form onSubmit={applyRange} className="mb-6 flex flex-wrap items-end gap-3 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-4 text-xs">
                <div>
                    <label htmlFor="rep-from" className="block uppercase">Dari Tanggal</label>
                    <input id="rep-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 min-h-[40px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3" />
                </div>
                <div>
                    <label htmlFor="rep-to" className="block uppercase">Sampai Tanggal</label>
                    <input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 min-h-[40px] border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3" />
                </div>
                <button type="submit" className="min-h-[40px] bg-[#191919] px-5 font-display tracking-[0.12em] text-[#F7F6F0] uppercase">
                    Terapkan Periode
                </button>
            </form>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] uppercase text-[var(--gs-muted)]">Omzet Lunas (Paid)</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{formatIDR(summary.paid_revenue)}</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] uppercase text-[var(--gs-muted)]">Pesanan Lunas</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{summary.paid_order_count}</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] uppercase text-[var(--gs-muted)]">Rata-Rata Nilai Pesanan</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{formatIDR(summary.average_order_value)}</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] uppercase text-[var(--gs-muted)]">Pending (Bukan Omzet)</p>
                    <p className="mt-2 font-display text-2xl font-semibold text-[var(--gs-muted)] tabular-nums">
                        {formatIDR(summary.pending_unverified_total)}
                    </p>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                    <div className="border-b border-[var(--gs-border)] px-5 py-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                            Omzet Lunas Harian ({from} s/d {to})
                        </h2>
                    </div>
                    {dailySales.length === 0 ? (
                        <p className="p-8 text-center text-xs text-[var(--gs-muted)]">Belum ada pesanan terbayar pada rentang tanggal ini.</p>
                    ) : (
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-[var(--gs-hairline)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                <tr>
                                    <th className="px-4 py-2.5">Tanggal</th>
                                    <th className="px-4 py-2.5 text-center">Order</th>
                                    <th className="px-4 py-2.5 text-right">Omzet</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--gs-hairline)]">
                                {dailySales.map((d) => (
                                    <tr key={d.sale_date}>
                                        <td className="px-4 py-2.5">{formatDateID(d.sale_date)}</td>
                                        <td className="px-4 py-2.5 text-center tabular-nums">{d.order_count}</td>
                                        <td className="px-4 py-2.5 text-right font-medium tabular-nums">{formatIDR(Number(d.revenue))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>

                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                    <div className="border-b border-[var(--gs-border)] px-5 py-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Item Terlaris (Lunas)</h2>
                    </div>
                    {topItems.length === 0 ? (
                        <p className="p-8 text-center text-xs text-[var(--gs-muted)]">Belum ada data penjualan produk lunas pada periode ini.</p>
                    ) : (
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-[var(--gs-hairline)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                <tr>
                                    <th className="px-4 py-2.5">Produk / SKU</th>
                                    <th className="px-4 py-2.5 text-center">Terjual</th>
                                    <th className="px-4 py-2.5 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--gs-hairline)]">
                                {topItems.map((item) => (
                                    <tr key={item.sku}>
                                        <td className="px-4 py-2.5">
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-[11px] text-[var(--gs-muted)]">{item.sku}</p>
                                        </td>
                                        <td className="px-4 py-2.5 text-center tabular-nums">{item.total_qty}</td>
                                        <td className="px-4 py-2.5 text-right font-medium tabular-nums">{formatIDR(Number(item.total_sales))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>
            </div>

            <section className="mt-6 border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                <div className="border-b border-[var(--gs-border)] px-5 py-4">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Varian Stok Rendah (&le; 5)</h2>
                </div>
                {lowStock.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[var(--gs-muted)]">Seluruh varian aktif memiliki stok aman (&gt; 5 unit).</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-[var(--gs-hairline)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                <tr>
                                    <th className="px-4 py-2.5">SKU</th>
                                    <th className="px-4 py-2.5">Produk</th>
                                    <th className="px-4 py-2.5 text-center">Fisik</th>
                                    <th className="px-4 py-2.5 text-center">Reservasi</th>
                                    <th className="px-4 py-2.5 text-center">Tersedia</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--gs-hairline)]">
                                {lowStock.map((v) => (
                                    <tr key={v.id}>
                                        <td className="px-4 py-2.5 font-medium">{v.sku}</td>
                                        <td className="px-4 py-2.5">
                                            <Link href={`/admin/products/${v.product_id}/edit`} className="underline">
                                                {v.product_name} ({v.color} / {v.size})
                                            </Link>
                                        </td>
                                        <td className="px-4 py-2.5 text-center tabular-nums">{v.stock_on_hand}</td>
                                        <td className="px-4 py-2.5 text-center tabular-nums">{v.stock_reserved}</td>
                                        <td className="px-4 py-2.5 text-center font-semibold text-[var(--gs-sale)] tabular-nums">{v.available_stock}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}
