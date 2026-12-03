import {
    AnimatedDigit,
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_TACTILE,
    HairlineDraw,
    MagneticWrap,
    MotionReveal,
} from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { CartPayload, SharedProps } from '@/types/godspeed';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface CartPageProps {
    cartData: CartPayload;
}

export default function CartPage({ cartData }: CartPageProps) {
    const { auth } = usePage<SharedProps>().props;
    const [busyId, setBusyId] = useState<number | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);

    const updateQuantity = (id: number, qty: number) => {
        setBusyId(id);
        router.patch(`/cart/items/${id}`, { quantity: qty }, { preserveScroll: true, onFinish: () => setBusyId(null) });
    };

    const removeItem = (id: number) => {
        setBusyId(id);
        router.delete(`/cart/items/${id}`, { preserveScroll: true, onFinish: () => setBusyId(null) });
    };

    const clearAll = () => {
        router.delete('/cart', { onFinish: () => setConfirmClear(false) });
    };

    return (
        <StorefrontLayout>
            <Head title="Tas Belanja | GodSpeed." />

            <div className="gs-container px-4 py-10 sm:px-8 lg:py-14">
                <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
                    <div>
                        <MotionReveal yOffset={10}>
                            <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">Keranjang</p>
                        </MotionReveal>
                        <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.08em] uppercase sm:text-3xl">
                            <EditorialTextMask delay={0.05}>
                                TAS BELANJA (<AnimatedDigit value={cartData.item_count} />)
                            </EditorialTextMask>
                        </h1>
                    </div>

                    {cartData.items.length > 0 && (
                        <div>
                            <AnimatePresence mode="wait" initial={false}>
                                {!confirmClear ? (
                                    <motion.button
                                        key="clear-trigger"
                                        type="button"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        whileTap={{ scale: 0.94 }}
                                        onClick={() => setConfirmClear(true)}
                                        className="min-h-[44px] text-xs text-[var(--gs-muted)] underline underline-offset-4 hover:text-[var(--gs-sale)]"
                                    >
                                        Kosongkan Tas
                                    </motion.button>
                                ) : (
                                    <motion.div
                                        key="clear-confirm"
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 10 }}
                                        transition={{ duration: 0.22, ease: GS_EASE }}
                                        className="flex items-center gap-2 text-xs"
                                    >
                                        <span>Hapus semua item?</span>
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.93 }}
                                            transition={GS_SPRING_TACTILE}
                                            onClick={clearAll}
                                            className="min-h-[40px] bg-[#9B332D] px-3 text-white uppercase"
                                        >
                                            Ya, Hapus
                                        </motion.button>
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.93 }}
                                            transition={GS_SPRING_TACTILE}
                                            onClick={() => setConfirmClear(false)}
                                            className="min-h-[40px] border border-[var(--gs-border)] px-3 uppercase"
                                        >
                                            Batal
                                        </motion.button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
                <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />

                {cartData.warnings.length > 0 && (
                    <motion.div
                        role="status"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 border border-[#9B332D]/40 bg-[#FBF1F0] p-4 text-xs text-[var(--gs-sale)]"
                    >
                        {cartData.warnings.map((w, i) => (
                            <p key={i}>{w}</p>
                        ))}
                    </motion.div>
                )}

                {cartData.items.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: GS_EASE }}
                        className="mt-10 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-6 py-20 text-center"
                    >
                        <p className="font-display text-base font-medium tracking-[0.08em] uppercase">Your bag is empty.</p>
                        <p className="mt-2 text-xs text-[var(--gs-muted)]">
                            Tambahkan pakaian pilihan Anda dari katalog untuk melanjutkan ke proses checkout.
                        </p>
                        <MagneticWrap pull={6} className="mt-6 inline-block">
                            <Link
                                href="/shop"
                                className="inline-flex min-h-[46px] items-center justify-center bg-[#191919] px-8 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                            >
                                Explore Collection
                            </Link>
                        </MagneticWrap>
                    </motion.div>
                ) : (
                    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-8">
                            <motion.ul
                                layout
                                className="divide-y divide-[var(--gs-border)] border-y border-[var(--gs-border)] bg-[var(--gs-surface)]"
                            >
                                <AnimatePresence mode="popLayout" initial={false}>
                                    {cartData.items.map((item, idx) => (
                                        <motion.li
                                            key={item.id}
                                            layout
                                            initial={{ opacity: 0, y: 16 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, x: -36, scale: 0.97 }}
                                            transition={{ duration: 0.35, delay: idx * 0.04, ease: GS_EASE }}
                                            className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                                        >
                                            <Link
                                                href={`/products/${item.product_slug}`}
                                                className="group h-28 w-24 shrink-0 overflow-hidden border border-[var(--gs-border)] bg-[var(--gs-subtle)]"
                                            >
                                                <img
                                                    src={item.image_url}
                                                    alt={item.image_alt}
                                                    width={96}
                                                    height={112}
                                                    onError={handleImageFallback}
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            </Link>

                                            <div className="min-w-0 flex-1">
                                                <Link
                                                    href={`/products/${item.product_slug}`}
                                                    className="font-display text-sm font-semibold tracking-[0.06em] uppercase hover:underline"
                                                >
                                                    {item.product_name}
                                                </Link>
                                                <p className="mt-1 text-xs text-[var(--gs-muted)]">
                                                    Warna: {item.color} | Ukuran: {item.size} | SKU: {item.sku}
                                                </p>
                                                <div className="mt-2 flex items-baseline gap-2 text-xs tabular-nums">
                                                    <span className={item.has_promo ? 'font-medium text-[var(--gs-sale)]' : 'font-medium'}>
                                                        {formatIDR(item.final_unit_price)}
                                                    </span>
                                                    {item.has_promo && (
                                                        <span className="text-[var(--gs-muted)] line-through">
                                                            {formatIDR(item.unit_price)}
                                                        </span>
                                                    )}
                                                    <span className="text-[var(--gs-muted)]">
                                                        (Sisa stok: {item.available_stock})
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                                                <motion.p
                                                    key={item.line_total}
                                                    initial={{ opacity: 0.5, y: -3 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="text-sm font-semibold tabular-nums"
                                                >
                                                    {formatIDR(item.line_total)}
                                                </motion.p>

                                                <div className="flex items-center gap-2">
                                                    <div className="inline-flex items-center border border-[var(--gs-border)]">
                                                        <motion.button
                                                            type="button"
                                                            whileTap={{ scale: 0.84 }}
                                                            transition={GS_SPRING_TACTILE}
                                                            disabled={busyId === item.id}
                                                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                            aria-label={`Kurangi ${item.product_name}`}
                                                            className="flex h-11 w-11 items-center justify-center hover:bg-[var(--gs-subtle)]"
                                                        >
                                                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </motion.button>
                                                        <span className="flex w-8 items-center justify-center text-xs font-medium tabular-nums">
                                                            <AnimatedDigit value={item.quantity} />
                                                        </span>
                                                        <motion.button
                                                            type="button"
                                                            whileTap={{ scale: 0.84 }}
                                                            transition={GS_SPRING_TACTILE}
                                                            disabled={busyId === item.id || item.quantity >= item.available_stock}
                                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                            aria-label={`Tambah ${item.product_name}`}
                                                            className="flex h-11 w-11 items-center justify-center hover:bg-[var(--gs-subtle)] disabled:opacity-40"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </motion.button>
                                                    </div>

                                                    <motion.button
                                                        type="button"
                                                        whileHover={{ scale: 1.06 }}
                                                        whileTap={{ scale: 0.86 }}
                                                        transition={GS_SPRING_TACTILE}
                                                        disabled={busyId === item.id}
                                                        onClick={() => removeItem(item.id)}
                                                        aria-label={`Hapus ${item.product_name}`}
                                                        className="flex h-11 w-11 items-center justify-center border border-[var(--gs-border)] text-[var(--gs-muted)] transition-colors hover:border-[var(--gs-sale)] hover:text-[var(--gs-sale)]"
                                                    >
                                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                                    </motion.button>
                                                </div>
                                            </div>
                                        </motion.li>
                                    ))}
                                </AnimatePresence>
                            </motion.ul>
                        </div>

                        <aside className="lg:col-span-4">
                            <MotionReveal delay={0.12} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                                <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                    Ringkasan Belanja
                                </h2>

                                <dl className="mt-5 space-y-2.5 text-xs">
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--gs-muted)]">Subtotal</dt>
                                        <dd className="tabular-nums">{formatIDR(cartData.subtotal)}</dd>
                                    </div>
                                    {cartData.promo_discount > 0 && (
                                        <div className="flex justify-between text-[var(--gs-sale)]">
                                            <dt>Diskon Promo Aktif</dt>
                                            <dd className="tabular-nums">-{formatIDR(cartData.promo_discount)}</dd>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--gs-muted)]">Ongkos Kirim</dt>
                                        <dd className="text-[var(--gs-muted)]">Dihitung saat checkout</dd>
                                    </div>
                                    <div className="flex justify-between border-t border-[var(--gs-border)] pt-3 text-sm font-semibold">
                                        <dt>Total Sementara</dt>
                                        <motion.dd
                                            key={cartData.grand_total}
                                            initial={{ opacity: 0.5, scale: 0.96 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={GS_SPRING_TACTILE}
                                            className="tabular-nums"
                                        >
                                            {formatIDR(cartData.grand_total)}
                                        </motion.dd>
                                    </div>
                                </dl>

                                <MagneticWrap pull={5} className="mt-6 block w-full">
                                    <Link
                                        href="/checkout"
                                        className="flex min-h-[48px] w-full items-center justify-center bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935]"
                                    >
                                        Lanjut ke Checkout
                                    </Link>
                                </MagneticWrap>

                                {!auth.user && (
                                    <p className="mt-3 text-[11px] leading-relaxed text-[var(--gs-muted)]">
                                        Belum masuk akun? Anda akan diarahkan untuk mendaftar atau masuk terlebih dahulu. Isi keranjang Anda tetap tersimpan otomatis.
                                    </p>
                                )}
                            </MotionReveal>
                        </aside>
                    </div>
                )}
            </div>
        </StorefrontLayout>
    );
}
