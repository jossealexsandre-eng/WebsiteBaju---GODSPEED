import { AccountLayout } from '@/layouts/AccountLayout';
import { formatDateTimeID, formatIDR, handleImageFallback, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link, router } from '@inertiajs/react';

interface OrderDetailProps {
    order: OrderData;
}

export default function AccountOrderDetailPage({ order }: OrderDetailProps) {
    const cancelOrder = () => {
        if (!window.confirm('Batalkan pesanan ini dan lepaskan reservasi stok?')) {
            return;
        }
        router.post(`/account/orders/${order.order_number}/cancel`);
    };

    return (
        <AccountLayout title={`Pesanan ${order.order_number}`}>
            <Head title={`Pesanan ${order.order_number} | GodSpeed.`} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                    <div className="space-y-1">
                        <p className="text-[var(--gs-muted)]">Dibuat: {formatDateTimeID(order.placed_at)}</p>
                        {order.paid_at && <p className="text-[var(--gs-success)]">Dibayar: {formatDateTimeID(order.paid_at)}</p>}
                        {order.tracking_number && (
                            <p className="font-medium text-[#191919]">Nomor Resi: {order.tracking_number}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <span className={`border px-3 py-1 font-medium uppercase ${orderStatusBadgeClass(order.status)}`}>
                            {order.status_label}
                        </span>
                        {order.status === 'pending_payment' && (
                            <>
                                <Link
                                    href={`/checkout/pay/${order.order_number}`}
                                    className="inline-flex min-h-[42px] items-center bg-[#191919] px-4 font-display text-[11px] tracking-[0.14em] text-[#F7F6F0] uppercase"
                                >
                                    Lanjut Bayar
                                </Link>
                                <button
                                    type="button"
                                    onClick={cancelOrder}
                                    className="inline-flex min-h-[42px] items-center border border-[var(--gs-sale)] px-4 font-display text-[11px] tracking-[0.12em] text-[var(--gs-sale)] uppercase"
                                >
                                    Batalkan
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5">
                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Snapshot Item Pesanan</h2>
                    <ul className="mt-4 divide-y divide-[var(--gs-hairline)]">
                        {order.items?.map((item) => (
                            <li key={item.id} className="flex items-center gap-4 py-3 text-xs">
                                <img
                                    src={item.image_url_snapshot || '/images/fallback-garment.svg'}
                                    alt={item.product_name_snapshot}
                                    width={56}
                                    height={70}
                                    onError={handleImageFallback}
                                    className="h-16 w-14 border border-[var(--gs-border)] object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium uppercase">{item.product_name_snapshot}</p>
                                    <p className="text-[var(--gs-muted)]">
                                        {item.color_snapshot} / {item.size_snapshot} | SKU: {item.sku_snapshot}
                                    </p>
                                    <p className="text-[var(--gs-muted)] tabular-nums">
                                        {item.quantity} x {formatIDR(item.unit_price - item.unit_discount)}
                                    </p>
                                </div>
                                <span className="font-semibold tabular-nums">{formatIDR(item.line_total)}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {order.address && (
                        <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                            <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Alamat Tujuan</h2>
                            <p className="mt-3 font-medium">{order.address.recipient_name} ({order.address.phone})</p>
                            <p className="mt-1 text-[var(--gs-muted)]">{order.address.detail}</p>
                            <p className="text-[var(--gs-muted)]">
                                Kec. {order.address.district}, {order.address.city}, {order.address.province} {order.address.postal_code}
                            </p>
                            <p className="mt-3 border-t border-[var(--gs-hairline)] pt-2 text-[var(--gs-muted)]">
                                Layanan: {order.shipping_method_snapshot}
                            </p>
                        </div>
                    )}

                    <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 text-xs">
                        <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Rincian Pembayaran</h2>
                        <dl className="mt-3 space-y-2">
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
                                <dt className="text-[var(--gs-muted)]">Ongkos Kirim</dt>
                                <dd className="tabular-nums">{formatIDR(order.shipping_cost)}</dd>
                            </div>
                            <div className="flex justify-between border-t border-[#191919] pt-2 text-sm font-semibold">
                                <dt>Grand Total</dt>
                                <dd className="tabular-nums">{formatIDR(order.grand_total)}</dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>
        </AccountLayout>
    );
}
