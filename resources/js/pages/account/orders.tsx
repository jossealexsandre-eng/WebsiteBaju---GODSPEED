import { AccountLayout } from '@/layouts/AccountLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';

interface OrdersPageProps {
    orders: {
        data: OrderData[];
        links: { url: string | null; label: string; active: boolean }[];
        last_page: number;
    };
}

export default function AccountOrdersPage({ orders }: OrdersPageProps) {
    return (
        <AccountLayout title="Riwayat Pesanan">
            <Head title="Riwayat Pesanan | GodSpeed." />

            {orders.data.length === 0 ? (
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-12 text-center">
                    <p className="font-display text-sm font-medium tracking-[0.08em] uppercase">Belum ada pesanan</p>
                    <p className="mt-2 text-xs text-[var(--gs-muted)]">Pesanan yang Anda buat akan muncul di sini beserta status pembayaran dan pengiriman.</p>
                    <Link
                        href="/shop"
                        className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                    >
                        Jelajahi Katalog
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.data.map((order) => (
                        <article key={order.id} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gs-hairline)] pb-3">
                                <div>
                                    <p className="font-display text-sm font-semibold">{order.order_number}</p>
                                    <p className="text-[var(--gs-muted)]">{formatDateTimeID(order.placed_at)}</p>
                                </div>
                                <span className={`border px-3 py-1 font-medium uppercase ${orderStatusBadgeClass(order.status)}`}>
                                    {order.status_label}
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                                <div className="space-y-1 text-[var(--gs-muted)]">
                                    <p>{order.items?.length ?? 0} jenis item | {order.shipping_method_snapshot}</p>
                                    {order.tracking_number && <p className="text-[#191919]">Resi: <strong>{order.tracking_number}</strong></p>}
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-semibold tabular-nums">{formatIDR(order.grand_total)}</span>
                                    {order.status === 'pending_payment' && (
                                        <Link
                                            href={`/checkout/pay/${order.order_number}`}
                                            className="inline-flex min-h-[40px] items-center bg-[#191919] px-4 font-display text-[11px] tracking-[0.12em] text-[#F7F6F0] uppercase"
                                        >
                                            Bayar
                                        </Link>
                                    )}
                                    <Link
                                        href={`/account/orders/${order.order_number}`}
                                        className="inline-flex min-h-[40px] items-center border border-[#191919] px-4 font-display text-[11px] tracking-[0.12em] uppercase"
                                    >
                                        Detail
                                    </Link>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </AccountLayout>
    );
}
