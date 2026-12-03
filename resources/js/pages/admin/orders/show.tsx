import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface AdminOrderShowProps {
    order: OrderData & {
        reservations?: {
            id: number;
            quantity: number;
            status: string;
            expires_at: string;
            variant?: { sku: string; size: string; color: string };
        }[];
    };
    allowedTransitions: { value: string; label: string }[];
    dokuConfigured: boolean;
}

export default function AdminOrderShowPage({ order, allowedTransitions, dokuConfigured }: AdminOrderShowProps) {
    const statusForm = useForm({
        status: allowedTransitions[0]?.value ?? '',
        tracking_number: order.tracking_number ?? '',
    });

    const trackingForm = useForm({
        tracking_number: order.tracking_number ?? '',
    });

    const handleStatusUpdate = (e: FormEvent) => {
        e.preventDefault();
        statusForm.patch(`/admin/orders/${order.order_number}/status`, { preserveScroll: true });
    };

    const handleTrackingUpdate = (e: FormEvent) => {
        e.preventDefault();
        trackingForm.patch(`/admin/orders/${order.order_number}/tracking`, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title={`Pesanan ${order.order_number}`}
            subtitle={`Dibuat ${formatDateTimeID(order.placed_at)} oleh ${order.user?.name} (${order.user?.email})`}
            actions={
                <div className="flex flex-wrap gap-2">
                    {dokuConfigured && order.status === 'pending_payment' && (
                        <button
                            type="button"
                            onClick={() => router.post(`/admin/orders/${order.order_number}/check-status`, {}, { preserveScroll: true })}
                            className="min-h-[42px] border border-[#191919] px-4 text-xs uppercase hover:bg-[#191919] hover:text-[#F7F6F0]"
                        >
                            Cek Status DOKU API
                        </button>
                    )}
                    <Link href="/admin/orders" className="inline-flex min-h-[42px] items-center border border-[var(--gs-border)] bg-[var(--gs-surface)] px-4 text-xs uppercase">
                        Kembali
                    </Link>
                </div>
            }
        >
            <Head title={`Pesanan ${order.order_number} | Admin GodSpeed.`} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-8">
                    <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                        <div className="flex items-center justify-between border-b border-[var(--gs-hairline)] pb-3">
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Snapshot Item</h2>
                            <span className={`border px-2.5 py-0.5 text-xs uppercase ${orderStatusBadgeClass(order.status)}`}>
                                {order.status_label}
                            </span>
                        </div>

                        <ul className="mt-3 divide-y divide-[var(--gs-hairline)] text-xs">
                            {order.items?.map((item) => (
                                <li key={item.id} className="flex items-center justify-between gap-4 py-3">
                                    <div>
                                        <p className="font-medium uppercase">{item.product_name_snapshot}</p>
                                        <p className="text-[var(--gs-muted)]">
                                            SKU: {item.sku_snapshot} | {item.color_snapshot} / {item.size_snapshot} | {item.quantity} unit
                                        </p>
                                    </div>
                                    <span className="font-semibold tabular-nums">{formatIDR(item.line_total)}</span>
                                </li>
                            ))}
                        </ul>

                        <dl className="mt-4 space-y-1.5 border-t border-[var(--gs-border)] pt-4 text-xs">
                            <div className="flex justify-between">
                                <dt className="text-[var(--gs-muted)]">Subtotal</dt>
                                <dd className="tabular-nums">{formatIDR(order.subtotal)}</dd>
                            </div>
                            {order.promo_discount > 0 && (
                                <div className="flex justify-between text-[var(--gs-sale)]">
                                    <dt>Diskon Promo</dt>
                                    <dd className="tabular-nums">-{formatIDR(order.promo_discount)}</dd>
                                </div>
                            )}
                            {order.coupon_discount > 0 && (
                                <div className="flex justify-between text-[var(--gs-success)]">
                                    <dt>Kupon ({order.discount_code})</dt>
                                    <dd className="tabular-nums">-{formatIDR(order.coupon_discount)}</dd>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <dt className="text-[var(--gs-muted)]">Ongkir ({order.shipping_method_snapshot})</dt>
                                <dd className="tabular-nums">{formatIDR(order.shipping_cost)}</dd>
                            </div>
                            <div className="flex justify-between border-t border-[#191919] pt-2 text-sm font-semibold">
                                <dt>Grand Total</dt>
                                <dd className="tabular-nums">{formatIDR(order.grand_total)}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                        <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Sesi Pembayaran &amp; Log Webhook</h2>
                        {order.payments && order.payments.length > 0 ? (
                            <div className="mt-3 space-y-4">
                                {order.payments.map((pay) => (
                                    <div key={pay.id} className="border border-[var(--gs-hairline)] p-3.5">
                                        <div className="flex flex-wrap justify-between gap-2">
                                            <p className="font-semibold">Invoice: {pay.invoice_number}</p>
                                            <span className="uppercase">{pay.status}</span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-[var(--gs-muted)]">
                                            Provider: {pay.provider} | Channel: {pay.channel ?? '-'} | Nominal: {formatIDR(pay.amount)}
                                        </p>
                                        {pay.events && pay.events.length > 0 && (
                                            <ul className="mt-2 space-y-1 border-t border-[var(--gs-hairline)] pt-2 text-[11px]">
                                                {pay.events.map((ev) => (
                                                    <li key={ev.id} className="flex justify-between">
                                                        <span>
                                                            Event {ev.status} ({ev.validated ? 'Signature Valid' : 'Invalid'})
                                                        </span>
                                                        <span className="text-[var(--gs-muted)]">{formatDateTimeID(ev.received_at)}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-3 text-[var(--gs-muted)]">Belum ada sesi DOKU Checkout yang dipicu untuk pesanan ini.</p>
                        )}
                    </section>

                    {order.reservations && order.reservations.length > 0 && (
                        <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                            <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Reservasi Stok</h2>
                            <ul className="mt-3 divide-y divide-[var(--gs-hairline)]">
                                {order.reservations.map((r) => (
                                    <li key={r.id} className="flex justify-between py-2">
                                        <span>
                                            {r.variant?.sku} ({r.variant?.color}/{r.variant?.size}) x {r.quantity}
                                        </span>
                                        <span className="uppercase">{r.status}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                <div className="space-y-6 lg:col-span-4">
                    {order.address && (
                        <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                            <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Alamat Pengiriman</h2>
                            <p className="mt-3 font-medium">{order.address.recipient_name}</p>
                            <p className="text-[var(--gs-muted)]">{order.address.phone}</p>
                            <p className="mt-2 text-[var(--gs-muted)]">{order.address.detail}</p>
                            <p className="text-[var(--gs-muted)]">
                                Kec. {order.address.district}, {order.address.city}, {order.address.province} {order.address.postal_code}
                            </p>
                        </section>
                    )}

                    <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                        <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Pembaruan Fulfillment</h2>
                        {allowedTransitions.length === 0 ? (
                            <p className="mt-3 text-[var(--gs-muted)]">
                                Tidak ada transisi status manual lebih lanjut dari status <strong>{order.status_label}</strong>.
                            </p>
                        ) : (
                            <form onSubmit={handleStatusUpdate} className="mt-3 space-y-3">
                                <div>
                                    <label htmlFor="adm-next-status" className="block uppercase">Status Berikutnya</label>
                                    <select
                                        id="adm-next-status"
                                        value={statusForm.data.status}
                                        onChange={(e) => statusForm.setData('status', e.target.value)}
                                        className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3"
                                    >
                                        {allowedTransitions.map((opt) => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <p className="text-[11px] text-[var(--gs-muted)]">
                                    Catatan: Pesanan belum bayar tidak bisa ditandai lunas secara manual tanpa notifikasi/verifikasi DOKU (kecuali penanganan kasus Needs Review).
                                </p>
                                <button
                                    type="submit"
                                    disabled={statusForm.processing}
                                    className="min-h-[44px] w-full bg-[#191919] font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase"
                                >
                                    Perbarui Status
                                </button>
                            </form>
                        )}
                    </section>

                    <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                        <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Nomor Resi Pengiriman (Manual)</h2>
                        <form onSubmit={handleTrackingUpdate} className="mt-3 space-y-3">
                            <label htmlFor="adm-resi" className="sr-only">Nomor Resi</label>
                            <input
                                id="adm-resi"
                                type="text"
                                value={trackingForm.data.tracking_number}
                                onChange={(e) => trackingForm.setData('tracking_number', e.target.value)}
                                placeholder="Contoh: JNE-CGK000123456"
                                className="min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3"
                            />
                            <button
                                type="submit"
                                disabled={trackingForm.processing}
                                className="min-h-[42px] w-full border border-[#191919] font-display text-xs tracking-[0.12em] uppercase hover:bg-[#191919] hover:text-[#F7F6F0]"
                            >
                                Simpan Nomor Resi
                            </button>
                        </form>
                    </section>
                </div>
            </div>
        </AdminLayout>
    );
}
