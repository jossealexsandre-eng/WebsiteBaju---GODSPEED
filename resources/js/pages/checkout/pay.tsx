import {
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_TACTILE,
    MagneticWrap,
} from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData } from '@/types/godspeed';
import { Head, Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

interface CheckoutPayProps {
    order: OrderData;
    dokuConfigured: boolean;
    dokuEnv: string;
    paymentUrl: string | null;
}

export default function CheckoutPayPage({ order, dokuConfigured, dokuEnv, paymentUrl }: CheckoutPayProps) {
    const [submitting, setSubmitting] = useState(false);

    const initiateDoku = () => {
        setSubmitting(true);
        router.post(
            `/checkout/pay/${order.order_number}`,
            {},
            {
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <StorefrontLayout>
            <Head title={`Pembayaran ${order.order_number} | GodSpeed.`} />

            <div className="gs-container max-w-3xl px-4 py-12 sm:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, ease: GS_EASE }}
                    className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gs-border)] pb-5">
                        <div>
                            <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                                Nomor Pesanan
                            </p>
                            <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase">
                                <EditorialTextMask>{order.order_number}</EditorialTextMask>
                            </h1>
                        </div>
                        <span className={`border px-3 py-1 text-xs font-medium uppercase ${orderStatusBadgeClass(order.status)}`}>
                            {order.status_label}
                        </span>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 border-b border-[var(--gs-hairline)] pb-6 text-xs sm:grid-cols-2">
                        <div>
                            <p className="text-[var(--gs-muted)] uppercase">Total Tagihan (IDR)</p>
                            <p className="mt-1 text-2xl font-semibold tabular-nums">{formatIDR(order.grand_total)}</p>
                        </div>
                        <div>
                            <p className="text-[var(--gs-muted)] uppercase">Batas Waktu Reservasi Stok</p>
                            <p className="mt-1 font-medium">{formatDateTimeID(order.payment_expires_at)}</p>
                            <p className="mt-0.5 text-[11px] text-[var(--gs-muted)]">
                                Lingkungan pembayaran: DOKU Checkout ({dokuEnv})
                            </p>
                        </div>
                    </div>

                    {order.items && (
                        <div className="mt-6 border-b border-[var(--gs-hairline)] pb-6">
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Rincian Barang
                            </h2>
                            <ul className="mt-3 divide-y divide-[var(--gs-hairline)] text-xs">
                                {order.items.map((item) => (
                                    <li key={item.id} className="flex justify-between py-2.5">
                                        <span>
                                            {item.product_name_snapshot} ({item.color_snapshot} / {item.size_snapshot}) x{' '}
                                            {item.quantity}
                                        </span>
                                        <span className="font-medium tabular-nums">{formatIDR(item.line_total)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mt-6 space-y-4">
                        {paymentUrl ? (
                            <MagneticWrap pull={5} className="block w-full">
                                <a
                                    href={paymentUrl}
                                    className="flex min-h-[50px] w-full items-center justify-center gap-2 bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935]"
                                >
                                    <span>Lanjutkan ke Halaman DOKU Checkout</span>
                                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                </a>
                            </MagneticWrap>
                        ) : dokuConfigured ? (
                            <MagneticWrap pull={5} className="block w-full">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={initiateDoku}
                                    className="flex min-h-[50px] w-full items-center justify-center gap-2 bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935] disabled:opacity-60"
                                >
                                    <span>
                                        {submitting ? 'Menghubungkan ke DOKU Sandbox...' : 'Bayar Sekarang via DOKU Checkout'}
                                    </span>
                                </button>
                            </MagneticWrap>
                        ) : (
                            <div className="border border-[#9B332D]/40 bg-[#FBF1F0] p-5 text-xs leading-relaxed text-[#7A2520]">
                                <p className="font-semibold uppercase">DOKU Sandbox Belum Dikonfigurasi</p>
                                <p className="mt-2">
                                    Pesanan <strong>{order.order_number}</strong> berhasil dibuat dan stok telah direservasi di MySQL. Untuk mengaktifkan redirect ke DOKU Hosted Checkout, isi `DOKU_CLIENT_ID` dan `DOKU_SECRET_KEY` dari DOKU Sandbox Dashboard pada file `.env`, lalu muat ulang halaman ini.
                                </p>
                                <p className="mt-2">
                                    Status pesanan tetap <strong>Menunggu pembayaran</strong> sampai webhook terverifikasi dari DOKU diterima server.
                                </p>
                            </div>
                        )}

                        <div className="flex items-start gap-2.5 bg-[var(--gs-bg)] p-3.5 text-[11px] leading-relaxed text-[var(--gs-muted)]">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#191919]" aria-hidden="true" />
                            <p>
                                GodSpeed. tidak pernah menyimpan nomor kartu atau kredensial pembayaran Anda. Status lunas hanya diperbarui setelah server menerima dan memverifikasi tanda tangan kriptografi notifikasi DOKU.
                            </p>
                        </div>

                        <div className="flex flex-wrap justify-between gap-3 pt-2 text-xs">
                            <motion.div whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                <Link
                                    href={`/account/orders/${order.order_number}`}
                                    className="inline-flex min-h-[44px] items-center underline underline-offset-4"
                                >
                                    Lihat Detail Pesanan
                                </Link>
                            </motion.div>
                            <motion.div whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                <Link
                                    href="/shop"
                                    className="inline-flex min-h-[44px] items-center text-[var(--gs-muted)] hover:text-[#191919]"
                                >
                                    Kembali Belanja
                                </Link>
                            </motion.div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </StorefrontLayout>
    );
}
