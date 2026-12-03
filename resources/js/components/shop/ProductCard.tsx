import { GS_EASE, GS_SPRING_TACTILE } from '@/components/motion/GodSpeedMotion';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { ProductCardData, SharedProps } from '@/types/godspeed';
import { Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Heart } from 'lucide-react';
import { useState } from 'react';

interface ProductCardProps {
    product: ProductCardData;
}

export function ProductCard({ product }: ProductCardProps) {
    const { auth } = usePage<SharedProps>().props;
    const [toggling, setToggling] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [heartBurstKey, setHeartBurstKey] = useState(0);

    const toggleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();

        if (!auth.user) {
            router.visit('/login');
            return;
        }

        setHeartBurstKey((k) => k + 1);
        setToggling(true);
        router.post(
            '/account/wishlist/toggle',
            { product_id: product.id },
            {
                preserveScroll: true,
                onFinish: () => setToggling(false),
            },
        );
    };

    const statusBadge = !product.in_stock
        ? { text: 'HABIS', className: 'bg-[#191919] text-[#F7F6F0]' }
        : product.has_promo
            ? { text: 'SALE', className: 'bg-[#9B332D] text-[#FFFFFF]' }
            : product.is_new
                ? { text: 'NEW', className: 'bg-[#191919] text-[#F7F6F0]' }
                : null;

    return (
        <motion.article
            onHoverStart={() => setHovered(true)}
            onHoverEnd={() => setHovered(false)}
            whileHover={{ y: -4 }}
            transition={GS_SPRING_TACTILE}
            className="group flex flex-col border border-[var(--gs-border)] bg-[var(--gs-surface)] transition-colors duration-300 hover:border-[#191919]/50"
        >
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--gs-subtle)]">
                <Link
                    href={`/products/${product.slug}`}
                    className="block h-full w-full"
                    aria-label={`Lihat detail ${product.name}`}
                >
                    <motion.img
                        src={product.primary_image.url}
                        alt={product.primary_image.alt}
                        width={640}
                        height={800}
                        loading="lazy"
                        onError={handleImageFallback}
                        animate={{ scale: hovered ? 1.045 : 1 }}
                        transition={{ duration: 0.65, ease: GS_EASE }}
                        className="h-full w-full object-cover object-center will-change-transform"
                    />
                    {product.hover_image && (
                        <motion.img
                            src={product.hover_image.url}
                            alt={product.hover_image.alt}
                            width={640}
                            height={800}
                            loading="lazy"
                            onError={handleImageFallback}
                            aria-hidden="true"
                            initial={false}
                            animate={{
                                opacity: hovered ? 1 : 0,
                                scale: hovered ? 1.02 : 1.07,
                            }}
                            transition={{ duration: 0.45, ease: GS_EASE }}
                            className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
                        />
                    )}

                    {/* Subtle editorial quick-view cue rising cleanly from bottom edge */}
                    <motion.div
                        aria-hidden="true"
                        initial={false}
                        animate={{
                            y: hovered ? 0 : 14,
                            opacity: hovered ? 1 : 0,
                        }}
                        transition={{ duration: 0.28, ease: GS_EASE }}
                        className="pointer-events-none absolute inset-x-3 bottom-3 hidden items-center justify-between border border-[#191919]/15 bg-[#F7F6F0]/90 px-3 py-2 font-display text-[10px] font-medium tracking-[0.16em] text-[#191919] uppercase backdrop-blur-xs sm:flex"
                    >
                        <span>Lihat Detail</span>
                        <ArrowUpRight className="h-3 w-3" />
                    </motion.div>
                </Link>

                {statusBadge && (
                    <motion.span
                        initial={false}
                        animate={{ y: hovered ? -1 : 0 }}
                        transition={GS_SPRING_TACTILE}
                        className={`pointer-events-none absolute top-3 left-3 px-2 py-0.5 font-display text-[10px] font-semibold tracking-[0.14em] uppercase ${statusBadge.className}`}
                    >
                        {statusBadge.text}
                    </motion.span>
                )}

                <motion.button
                    type="button"
                    onClick={toggleWishlist}
                    disabled={toggling}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.84 }}
                    transition={GS_SPRING_TACTILE}
                    aria-label={product.is_wishlisted ? `Hapus ${product.name} dari wishlist` : `Simpan ${product.name} ke wishlist`}
                    aria-pressed={product.is_wishlisted}
                    className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center bg-[#F7F6F0]/85 text-[#191919] transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                >
                    <AnimatePresence>
                        {heartBurstKey > 0 && (
                            <motion.span
                                key={heartBurstKey}
                                initial={{ scale: 0.4, opacity: 0.8 }}
                                animate={{ scale: 1.9, opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.45, ease: GS_EASE }}
                                aria-hidden="true"
                                className="pointer-events-none absolute h-6 w-6 rounded-full border border-current"
                            />
                        )}
                    </AnimatePresence>
                    <motion.span
                        key={`${product.is_wishlisted}-${heartBurstKey}`}
                        initial={heartBurstKey > 0 ? { scale: 0.65 } : false}
                        animate={{ scale: [1, 1.32, 0.92, 1] }}
                        transition={{ duration: 0.36, ease: GS_EASE }}
                    >
                        <Heart
                            className="h-4 w-4"
                            aria-hidden="true"
                            fill={product.is_wishlisted ? 'currentColor' : 'none'}
                            strokeWidth={1.6}
                        />
                    </motion.span>
                </motion.button>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-2 border-t border-[var(--gs-hairline)] p-3.5 sm:p-4">
                <div>
                    {product.category && (
                        <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">
                            {product.category.name}
                        </p>
                    )}
                    <h3 className="mt-1 font-display text-xs font-medium tracking-[0.06em] text-[var(--gs-ink)] uppercase sm:text-[13px]">
                        <Link href={`/products/${product.slug}`} className="hover:underline underline-offset-4">
                            {product.name}
                        </Link>
                    </h3>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                        <span className={`whitespace-nowrap text-xs font-medium sm:text-sm ${product.has_promo ? 'text-[var(--gs-sale)]' : 'text-[var(--gs-ink)]'}`}>
                            {formatIDR(product.final_price)}
                        </span>
                        {product.has_promo && product.base_price > product.final_price && (
                            <span className="whitespace-nowrap text-[11px] text-[var(--gs-muted)] line-through sm:text-xs">
                                {formatIDR(product.base_price)}
                            </span>
                        )}
                    </div>

                    {product.colors.length > 0 && (
                        <div className="flex items-center gap-1" aria-label={`${product.colors.length} pilihan warna`}>
                            {product.colors.slice(0, 4).map((c) => (
                                <motion.span
                                    key={c.name}
                                    title={c.name}
                                    whileHover={{ scale: 1.35 }}
                                    transition={GS_SPRING_TACTILE}
                                    className="inline-block h-2.5 w-2.5 border border-[#191919]/30"
                                    style={{ backgroundColor: c.hex }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </motion.article>
    );
}
