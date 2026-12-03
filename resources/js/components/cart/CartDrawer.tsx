import {
    AnimatedDigit,
    GS_EASE,
    GS_SPRING_DRAWER,
    GS_SPRING_TACTILE,
} from '@/components/motion/GodSpeedMotion';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { CartPayload } from '@/types/godspeed';
import { Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface CartDrawerProps {
    open: boolean;
    onClose: () => void;
    cart: CartPayload | null;
}

export function CartDrawer({ open, onClose, cart }: CartDrawerProps) {
    const [busyId, setBusyId] = useState<number | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    const items = cart?.items ?? [];

    const updateQuantity = (itemId: number, nextQty: number) => {
        setBusyId(itemId);
        router.patch(
            `/cart/items/${itemId}`,
            { quantity: nextQty },
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            },
        );
    };

    const removeItem = (itemId: number) => {
        setBusyId(itemId);
        router.delete(`/cart/items/${itemId}`, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    key="cart-drawer-dialog"
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 1, transition: { duration: 0.26 } }}
                    className="fixed inset-0 z-50 flex justify-end"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Tas Belanja"
                >
                    <motion.button
                        type="button"
                        aria-label="Tutup tas belanja"
                        onClick={onClose}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.26, ease: GS_EASE } }}
                        exit={{ opacity: 0, transition: { duration: 0.22, ease: GS_EASE } }}
                        className="fixed inset-0 bg-[#191919]/45 backdrop-blur-[2px]"
                    />

                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0, transition: GS_SPRING_DRAWER }}
                        exit={{ x: '100%', transition: { duration: 0.24, ease: GS_EASE } }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={{ left: 0.04, right: 0.35 }}
                        onDragEnd={(_, info) => {
                            if (info.offset.x > 95 || info.velocity.x > 450) {
                                onClose();
                            }
                        }}
                        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--gs-border)] bg-[var(--gs-bg)] text-[var(--gs-ink)] shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-[var(--gs-border)] px-5 py-4">
                            <div>
                                <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">
                                    TAS BELANJA (<AnimatedDigit value={cart?.item_count ?? 0} />)
                                </h2>
                            </div>
                            <motion.button
                                type="button"
                                onClick={onClose}
                                whileHover={{ rotate: 90 }}
                                whileTap={{ scale: 0.88 }}
                                transition={GS_SPRING_TACTILE}
                                aria-label="Tutup panel keranjang"
                                className="flex h-11 w-11 items-center justify-center border border-transparent text-[var(--gs-ink)] hover:border-[var(--gs-border)]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </motion.button>
                        </div>

                        {cart?.warnings && cart.warnings.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="border-b border-[var(--gs-border)] bg-[#FBF1F0] px-5 py-3 text-xs text-[var(--gs-sale)]"
                            >
                                {cart.warnings.map((w, i) => (
                                    <p key={i}>{w}</p>
                                ))}
                            </motion.div>
                        )}

                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            {items.length === 0 ? (
                                <motion.div
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4, ease: GS_EASE }}
                                    className="flex h-full flex-col items-center justify-center py-16 text-center"
                                >
                                    <p className="font-display text-sm tracking-[0.08em] text-[var(--gs-ink)] uppercase">
                                        Tas belanja Anda kosong.
                                    </p>
                                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--gs-muted)]">
                                        Jelajahi katalog ready-to-wear kami dan pilih ukuran yang sesuai.
                                    </p>
                                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                        <Link
                                            href="/shop"
                                            onClick={onClose}
                                            className="mt-6 inline-flex min-h-[44px] items-center justify-center border border-[#191919] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935]"
                                        >
                                            Lihat Koleksi
                                        </Link>
                                    </motion.div>
                                </motion.div>
                            ) : (
                                <motion.ul layout className="divide-y divide-[var(--gs-border)]">
                                    <AnimatePresence mode="popLayout" initial={false}>
                                        {items.map((item, idx) => (
                                            <motion.li
                                                key={item.id}
                                                layout
                                                initial={{ opacity: 0, x: 24 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 40, scale: 0.96 }}
                                                transition={{ duration: 0.32, delay: idx * 0.03, ease: GS_EASE }}
                                                className="flex gap-4 py-4"
                                            >
                                                <Link
                                                    href={`/products/${item.product_slug}`}
                                                    onClick={onClose}
                                                    className="group h-24 w-20 shrink-0 overflow-hidden border border-[var(--gs-border)] bg-[var(--gs-subtle)]"
                                                >
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.image_alt}
                                                        width={80}
                                                        height={96}
                                                        onError={handleImageFallback}
                                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                    />
                                                </Link>

                                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <Link
                                                                href={`/products/${item.product_slug}`}
                                                                onClick={onClose}
                                                                className="block truncate font-display text-xs font-medium tracking-[0.06em] uppercase hover:underline"
                                                            >
                                                                {item.product_name}
                                                            </Link>
                                                            <p className="mt-1 text-xs text-[var(--gs-muted)]">
                                                                {item.color} / Ukuran {item.size}
                                                            </p>
                                                        </div>
                                                        <motion.button
                                                            type="button"
                                                            disabled={busyId === item.id}
                                                            onClick={() => removeItem(item.id)}
                                                            whileHover={{ scale: 1.1 }}
                                                            whileTap={{ scale: 0.85 }}
                                                            transition={GS_SPRING_TACTILE}
                                                            aria-label={`Hapus ${item.product_name}`}
                                                            className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--gs-muted)] hover:text-[var(--gs-sale)]"
                                                        >
                                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                                        </motion.button>
                                                    </div>

                                                    <div className="mt-2 flex items-center justify-between gap-2">
                                                        <div className="inline-flex items-center border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                                                            <motion.button
                                                                type="button"
                                                                disabled={busyId === item.id}
                                                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                                whileTap={{ scale: 0.84 }}
                                                                transition={GS_SPRING_TACTILE}
                                                                aria-label={`Kurangi jumlah ${item.product_name}`}
                                                                className="flex h-10 w-10 items-center justify-center hover:bg-[var(--gs-subtle)]"
                                                            >
                                                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </motion.button>
                                                            <span className="flex w-8 items-center justify-center text-xs font-medium tabular-nums">
                                                                <AnimatedDigit value={item.quantity} />
                                                            </span>
                                                            <motion.button
                                                                type="button"
                                                                disabled={busyId === item.id || item.quantity >= item.available_stock}
                                                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                                whileTap={{ scale: 0.84 }}
                                                                transition={GS_SPRING_TACTILE}
                                                                aria-label={`Tambah jumlah ${item.product_name}`}
                                                                className="flex h-10 w-10 items-center justify-center hover:bg-[var(--gs-subtle)] disabled:opacity-40"
                                                            >
                                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </motion.button>
                                                        </div>

                                                        <div className="text-right tabular-nums">
                                                            <motion.p
                                                                key={item.line_total}
                                                                initial={{ opacity: 0.5, y: -3 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                transition={{ duration: 0.25 }}
                                                                className="text-xs font-medium text-[var(--gs-ink)]"
                                                            >
                                                                {formatIDR(item.line_total)}
                                                            </motion.p>
                                                            {item.has_promo && (
                                                                <p className="text-[11px] text-[var(--gs-sale)]">
                                                                    Hemat {formatIDR(item.unit_discount * item.quantity)}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.li>
                                        ))}
                                    </AnimatePresence>
                                </motion.ul>
                            )}
                        </div>

                        {items.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.08, ease: GS_EASE }}
                                className="border-t border-[var(--gs-border)] bg-[var(--gs-surface)] px-5 py-4"
                            >
                                <div className="space-y-1.5 text-xs">
                                    <div className="flex justify-between text-[var(--gs-muted)]">
                                        <span>Subtotal</span>
                                        <span className="tabular-nums">{formatIDR(cart?.subtotal ?? 0)}</span>
                                    </div>
                                    {(cart?.promo_discount ?? 0) > 0 && (
                                        <div className="flex justify-between text-[var(--gs-sale)]">
                                            <span>Diskon Promo Aktif</span>
                                            <span className="tabular-nums">-{formatIDR(cart?.promo_discount ?? 0)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t border-[var(--gs-hairline)] pt-2 text-sm font-medium text-[var(--gs-ink)]">
                                        <span>Estimasi Total</span>
                                        <motion.span
                                            key={cart?.grand_total}
                                            initial={{ opacity: 0.5, scale: 0.96 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={GS_SPRING_TACTILE}
                                            className="tabular-nums"
                                        >
                                            {formatIDR(cart?.grand_total ?? 0)}
                                        </motion.span>
                                    </div>
                                    <p className="text-[11px] text-[var(--gs-muted)]">
                                        Ongkos kirim dihitung saat memilih zona pengiriman di halaman checkout.
                                    </p>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-2">
                                    <motion.div whileTap={{ scale: 0.98 }} transition={GS_SPRING_TACTILE}>
                                        <Link
                                            href="/checkout"
                                            onClick={onClose}
                                            className="flex min-h-[46px] w-full items-center justify-center bg-[#191919] px-5 font-display text-xs font-medium tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935]"
                                        >
                                            Lanjut ke Checkout
                                        </Link>
                                    </motion.div>
                                    <motion.div whileTap={{ scale: 0.98 }} transition={GS_SPRING_TACTILE}>
                                        <Link
                                            href="/cart"
                                            onClick={onClose}
                                            className="flex min-h-[44px] w-full items-center justify-center border border-[#191919] px-5 font-display text-xs font-medium tracking-[0.14em] text-[#191919] uppercase transition-colors hover:bg-[var(--gs-subtle)]"
                                        >
                                            Lihat Keranjang Lengkap
                                        </Link>
                                    </motion.div>
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
