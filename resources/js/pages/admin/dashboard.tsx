import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';

interface AdminDashboardProps {
    metrics: {
        paid_revenue: number;
        paid_orders: number;
        pending_orders: number;
        needs_review_orders: number;
        active_products: number;
        total_customers: number;
        live_promotions: number;
    };
    lowStockVariants: {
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
    recentOrders: OrderData[];
}

export default function AdminDashboardPage({ metrics, lowStockVariants, recentOrders }: AdminDashboardProps) {
    return (
        <AdminLayout
            title="Ringkasan Operasional"
            subtitle="Data real-time dari database MySQL godspeed. Omzet hanya menghitung pesanan dengan pembayaran terkonfirmasi."
            actions={
                <Link
                    href="/admin/products/create"
                    className="inline-flex min-h-[44px] items-center bg-[#191919] px-5 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                >
                    Tambah Produk Baru
                </Link>
            }
        >
            <Head title="Admin Dashboard | GodSpeed." />

            {metrics.needs_review_orders > 0 && (
                <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#9B332D] bg-[#FBF1F0] p-4 text-xs text-[#9B332D]">
                    <p>
                        <strong>Perhatian:</strong> Terdapat {metrics.needs_review_orders} pesanan dengan status <em>Perlu peninjauan</em> (pembayaran terlambat setelah reservasi dilepas).
                    </p>
                    <Link href="/admin/orders?status=needs_review" className="font-semibold underline underline-offset-4">
                        Tinjau Pesanan
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Omzet Terkonfirmasi (Paid)</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{formatIDR(metrics.paid_revenue)}</p>
                    <p className="mt-1 text-[11px] text-[var(--gs-muted)]">{metrics.paid_orders} pesanan lunas</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Menunggu Pembayaran</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{metrics.pending_orders}</p>
                    <p className="mt-1 text-[11px] text-[var(--gs-muted)]">Belum termasuk omzet</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Produk Aktif</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{metrics.active_products}</p>
                    <p className="mt-1 text-[11px] text-[var(--gs-muted)]">{metrics.live_promotions} promo sedang berjalan</p>
                </div>
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Pelanggan Terdaftar</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{metrics.total_customers}</p>
                    <p className="mt-1 text-[11px] text-[var(--gs-muted)]">Peran customer</p>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] lg:col-span-7">
                    <div className="flex items-center justify-between border-b border-[var(--gs-border)] px-5 py-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Pesanan Terbaru</h2>
                        <Link href="/admin/orders" className="text-xs underline underline-offset-4">
                            Semua Pesanan
                        </Link>
                    </div>

                    {recentOrders.length === 0 ? (
                        <p className="p-8 text-center text-xs text-[var(--gs-muted)]">
                            Belum ada transaksi masuk. Pesanan dari storefront akan muncul di sini.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[var(--gs-hairline)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                    <tr>
                                        <th className="px-4 py-3">Order</th>
                                        <th className="px-4 py-3">Pelanggan</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--gs-hairline)]">
                                    {recentOrders.map((order) => (
                                        <tr key={order.id} className="hover:bg-[var(--gs-bg)]">
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={`/admin/orders/${order.order_number}`}
                                                    className="font-display font-semibold hover:underline"
                                                >
                                                    {order.order_number}
                                                </Link>
                                                <p className="text-[11px] text-[var(--gs-muted)]">{formatDateTimeID(order.placed_at)}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p>{order.user?.name}</p>
                                                <p className="text-[11px] text-[var(--gs-muted)]">{order.user?.email}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-block border px-2 py-0.5 text-[11px] uppercase ${orderStatusBadgeClass(order.status)}`}>
                                                    {order.status_label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium tabular-nums">
                                                {formatIDR(order.grand_total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] lg:col-span-5">
                    <div className="flex items-center justify-between border-b border-[var(--gs-border)] px-5 py-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                            Peringatan Stok Rendah (&le; 3)
                        </h2>
                        <Link href="/admin/products" className="text-xs underline underline-offset-4">
                            Kelola Stok
                        </Link>
                    </div>

                    {lowStockVariants.length === 0 ? (
                        <p className="p-8 text-center text-xs text-[var(--gs-muted)]">
                            Seluruh varian aktif saat ini memiliki stok tersedia lebih dari 3 unit.
                        </p>
                    ) : (
                        <ul className="divide-y divide-[var(--gs-hairline)] text-xs">
                            {lowStockVariants.map((v) => (
                                <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3">
                                    <div className="min-w-0">
                                        <Link
                                            href={`/admin/products/${v.product_id}/edit`}
                                            className="block truncate font-medium hover:underline"
                                        >
                                            {v.product_name}
                                        </Link>
                                        <p className="text-[11px] text-[var(--gs-muted)]">
                                            {v.sku} ({v.color} / {v.size})
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right tabular-nums">
                                        <p className="font-semibold text-[var(--gs-sale)]">{v.available_stock} tersedia</p>
                                        <p className="text-[11px] text-[var(--gs-muted)]">
                                            Fisik {v.stock_on_hand} | Resv {v.stock_reserved}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
