import { EditorialTextMask, GS_EASE, GS_SPRING_TACTILE } from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';

interface PaymentReturnProps {
    order: OrderData | null;
    orderNumber: string;
    dokuEnv: string;
}

export default function PaymentReturnPage({ order, orderNumber, dokuEnv }: PaymentReturnProps) {
    return (
        <StorefrontLayout>
            <Head title="Status Pembayaran | GodSpeed." />

            <div className="gs-container max-w-2xl px-4 py-14 sm:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, ease: GS_EASE }}
                    className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10"
                >
                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                        Konfirmasi Pengembalian DOKU ({dokuEnv})
                    </p>
                    <h1 className="mt-2 font-display text-2xl font-semibold tracking-[0.06em] uppercase">
                        <EditorialTextMask>
                            {order?.status === 'paid'
                                ? 'Pembayaran Terverifikasi'
                                : 'Memeriksa Status Pembayaran'}
                        </EditorialTextMask>
                    </h1>

                    {order ? (
                        <div className="mt-6 space-y-5 text-xs">
                            <div className="flex items-center justify-between border-y border-[var(--gs-hairline)] py-4">
                                <div>
                                    <p className="text-[var(--gs-muted)] uppercase">Nomor Pesanan</p>
                                    <p className="mt-1 font-display text-sm font-semibold">{order.order_number}</p>
                                </div>
                                <span className={`border px-3 py-1 font-medium uppercase ${orderStatusBadgeClass(order.status)}`}>
                                    {order.status_label}
                                </span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-[var(--gs-muted)]">Total Pesanan</span>
                                <span className="font-semibold tabular-nums">{formatIDR(order.grand_total)}</span>
                            </div>

                            {order.status === 'pending_payment' && (
                                <p className="border border-[var(--gs-border)] bg-[var(--gs-bg)] p-4 leading-relaxed text-[var(--gs-muted)]">
                                    Halaman redirect browser bukan bukti final pembayaran. Pesanan akan otomatis berubah menjadi <strong>Pembayaran diterima</strong> segera setelah notifikasi webhook resmi DOKU terverifikasi oleh server kami.
                                </p>
                            )}

                            <div className="flex flex-wrap gap-3 pt-2">
                                <motion.div whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                    <Link
                                        href={`/account/orders/${order.order_number}`}
                                        className="inline-flex min-h-[46px] items-center justify-center bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                                    >
                                        Lihat Detail Pesanan
                                    </Link>
                                </motion.div>
                                {order.status === 'pending_payment' && (
                                    <motion.div whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                        <Link
                                            href={`/checkout/pay/${order.order_number}`}
                                            className="inline-flex min-h-[46px] items-center justify-center border border-[#191919] px-6 font-display text-xs tracking-[0.14em] uppercase"
                                        >
                                            Lanjutkan Pembayaran
                                        </Link>
                                    </motion.div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="mt-6 space-y-4 text-xs text-[var(--gs-muted)]">
                            <p>
                                {orderNumber
                                    ? `Silakan masuk ke akun Anda untuk memeriksa status pesanan ${orderNumber}.`
                                    : 'Nomor pesanan tidak ditemukan pada sesi ini.'}
                            </p>
                            <motion.div whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE} className="inline-block">
                                <Link
                                    href="/account/orders"
                                    className="inline-flex min-h-[46px] items-center justify-center bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                                >
                                    Buka Riwayat Pesanan
                                </Link>
                            </motion.div>
                        </div>
                    )}
                </motion.div>
            </div>
        </StorefrontLayout>
    );
}
