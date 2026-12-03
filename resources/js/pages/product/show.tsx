import {
    AnimatedDigit,
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_GLIDE,
    GS_SPRING_TACTILE,
    HairlineDraw,
    MagneticWrap,
    MotionReveal,
    MotionStaggerGrid,
    MotionStaggerItem,
} from '@/components/motion/GodSpeedMotion';
import { ProductCard } from '@/components/shop/ProductCard';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { ProductCardData, ProductDetailData, SharedProps } from '@/types/godspeed';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, Minus, Plus } from 'lucide-react';
import { FormEvent, ReactNode, useMemo, useState } from 'react';

interface ProductShowProps {
    product: ProductDetailData;
    relatedProducts: ProductCardData[];
}

function EditorialAccordion({
    title,
    defaultOpen = false,
    children,
}: {
    title: string;
    defaultOpen?: boolean;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className="py-4">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="flex w-full items-center justify-between text-left font-display text-xs font-semibold tracking-[0.14em] uppercase"
            >
                <span>{title}</span>
                <motion.span
                    animate={{ rotate: open ? 45 : 0 }}
                    transition={GS_SPRING_TACTILE}
                    className="inline-block text-base leading-none"
                    aria-hidden="true"
                >
                    +
                </motion.span>
            </button>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        key="accordion-body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: GS_EASE }}
                        className="overflow-hidden"
                    >
                        <div className="pt-3">{children}</div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

const gallerySlideVariants = {
    enter: (direction: number) => ({
        x: direction > 0 ? 48 : direction < 0 ? -48 : 0,
        opacity: 0,
        scale: 1.03,
    }),
    center: {
        x: 0,
        opacity: 1,
        scale: 1,
    },
    exit: (direction: number) => ({
        x: direction > 0 ? -48 : direction < 0 ? 48 : 0,
        opacity: 0,
        scale: 0.98,
    }),
};

export default function ProductShowPage({ product, relatedProducts }: ProductShowProps) {
    const { auth } = usePage<SharedProps>().props;
    const [[activeImageIdx, slideDirection], setGalleryState] = useState<[number, number]>([0, 0]);

    const goToImage = (nextIdx: number, explicitDir?: number) => {
        setGalleryState(([prevIdx]) => {
            const total = product.images.length;
            const normalized = ((nextIdx % total) + total) % total;
            const dir = explicitDir ?? (normalized >= prevIdx ? 1 : -1);
            return [normalized, dir];
        });
    };

    const uniqueColors = useMemo(() => {
        const seen = new Map<string, string>();
        product.variants.forEach((v) => {
            if (!seen.has(v.color)) {
                seen.set(v.color, v.color_hex);
            }
        });
        return Array.from(seen.entries()).map(([name, hex]) => ({ name, hex }));
    }, [product.variants]);

    const [selectedColor, setSelectedColor] = useState<string>(uniqueColors[0]?.name ?? '');
    const [selectedSize, setSelectedSize] = useState<string>(
        product.sizes.length === 1 ? product.sizes[0] : '',
    );
    const [quantity, setQuantity] = useState(1);
    const [selectionError, setSelectionError] = useState<string | null>(null);
    const [sizeShakeKey, setSizeShakeKey] = useState(0);
    const [wishlistPulseKey, setWishlistPulseKey] = useState(0);

    const variantsForColor = useMemo(
        () => product.variants.filter((v) => v.color === selectedColor),
        [product.variants, selectedColor],
    );

    const selectedVariant = useMemo(
        () => variantsForColor.find((v) => v.size === selectedSize) ?? null,
        [variantsForColor, selectedSize],
    );

    const addForm = useForm({
        variant_id: selectedVariant?.id ?? 0,
        quantity: 1,
    });

    const displayedPrice = selectedVariant ? selectedVariant.final_price : product.final_price;
    const displayedOriginalPrice = selectedVariant ? selectedVariant.original_price : product.base_price;
    const displayedHasPromo = selectedVariant ? selectedVariant.has_promo : product.has_promo;

    const currentImage = product.images[activeImageIdx] ?? product.images[0];

    const handleAddToBag = (e: FormEvent) => {
        e.preventDefault();
        setSelectionError(null);

        if (!selectedSize || !selectedVariant) {
            setSelectionError('Silakan pilih ukuran terlebih dahulu sebelum menambahkan ke tas.');
            setSizeShakeKey((k) => k + 1);
            return;
        }

        if (selectedVariant.available_stock <= 0) {
            setSelectionError('Varian ukuran dan warna yang dipilih sedang habis.');
            setSizeShakeKey((k) => k + 1);
            return;
        }

        router.post(
            '/cart/items',
            { variant_id: selectedVariant.id, quantity },
            {
                preserveScroll: true,
                onError: (errors) => {
                    setSelectionError(errors.variant_id || errors.quantity || 'Gagal menambahkan produk ke keranjang.');
                },
            },
        );
    };

    const handleToggleWishlist = () => {
        if (!auth.user) {
            router.visit('/login');
            return;
        }
        setWishlistPulseKey((k) => k + 1);
        router.post('/account/wishlist/toggle', { product_id: product.id }, { preserveScroll: true });
    };

    return (
        <StorefrontLayout>
            <Head>
                <title>{product.seo_title || `${product.name} | GodSpeed.`}</title>
                <meta name="description" content={product.seo_description || product.description} />
            </Head>

            <div className="gs-container px-4 py-8 sm:px-8 lg:py-12">
                <motion.nav
                    aria-label="Breadcrumb"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: GS_EASE }}
                    className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--gs-muted)]"
                >
                    <Link href="/" className="hover:text-[var(--gs-ink)]">
                        Home
                    </Link>
                    <span>/</span>
                    <Link href="/shop" className="hover:text-[var(--gs-ink)]">
                        Shop
                    </Link>
                    {product.category && (
                        <>
                            <span>/</span>
                            <Link href={`/categories/${product.category.slug}`} className="hover:text-[var(--gs-ink)]">
                                {product.category.name}
                            </Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="text-[var(--gs-ink)]">{product.name}</span>
                </motion.nav>

                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                    <div className="lg:col-span-7">
                        <div className="relative aspect-[4/5] w-full overflow-hidden border border-[var(--gs-border)] bg-[var(--gs-subtle)]">
                            <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
                                <motion.div
                                    key={currentImage.id ?? activeImageIdx}
                                    custom={slideDirection}
                                    variants={gallerySlideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: GS_EASE }}
                                    drag={product.images.length > 1 ? 'x' : false}
                                    dragConstraints={{ left: 0, right: 0 }}
                                    dragElastic={0.18}
                                    onDragEnd={(_, info) => {
                                        if (info.offset.x < -55) {
                                            goToImage(activeImageIdx + 1, 1);
                                        } else if (info.offset.x > 55) {
                                            goToImage(activeImageIdx - 1, -1);
                                        }
                                    }}
                                    className="h-full w-full cursor-grab active:cursor-grabbing"
                                >
                                    <img
                                        src={currentImage.url}
                                        alt={currentImage.alt}
                                        width={960}
                                        height={1200}
                                        fetchPriority="high"
                                        draggable={false}
                                        onError={handleImageFallback}
                                        className="h-full w-full object-cover select-none"
                                    />
                                </motion.div>
                            </AnimatePresence>

                            {product.images.length > 1 && (
                                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-between">
                                    <motion.button
                                        type="button"
                                        onClick={() => goToImage(activeImageIdx - 1, -1)}
                                        whileHover={{ scale: 1.06 }}
                                        whileTap={{ scale: 0.88 }}
                                        transition={GS_SPRING_TACTILE}
                                        aria-label="Foto sebelumnya"
                                        className="pointer-events-auto flex h-11 w-11 items-center justify-center border border-[var(--gs-border)] bg-[#F7F6F0]/90 text-[#191919] transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                                    >
                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                    </motion.button>
                                    <motion.button
                                        type="button"
                                        onClick={() => goToImage(activeImageIdx + 1, 1)}
                                        whileHover={{ scale: 1.06 }}
                                        whileTap={{ scale: 0.88 }}
                                        transition={GS_SPRING_TACTILE}
                                        aria-label="Foto berikutnya"
                                        className="pointer-events-auto flex h-11 w-11 items-center justify-center border border-[var(--gs-border)] bg-[#F7F6F0]/90 text-[#191919] transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                                    >
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </motion.button>
                                </div>
                            )}
                        </div>

                        {product.images.length > 1 && (
                            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                                {product.images.map((img, idx) => {
                                    const isActive = idx === activeImageIdx;
                                    return (
                                        <motion.button
                                            key={img.id || idx}
                                            type="button"
                                            whileHover={{ y: -2 }}
                                            whileTap={{ scale: 0.94 }}
                                            transition={GS_SPRING_TACTILE}
                                            onClick={() => goToImage(idx)}
                                            aria-label={`Tampilkan foto ${idx + 1}`}
                                            aria-current={isActive ? 'true' : undefined}
                                            className={`relative aspect-[4/5] overflow-hidden border bg-[var(--gs-subtle)] transition-opacity ${isActive ? 'border-transparent opacity-100' : 'border-[var(--gs-border)] opacity-70 hover:opacity-100'
                                                }`}
                                        >
                                            <img
                                                src={img.url}
                                                alt={img.alt}
                                                width={160}
                                                height={200}
                                                onError={handleImageFallback}
                                                className="h-full w-full object-cover"
                                            />
                                            {isActive && (
                                                <motion.span
                                                    layoutId="pdp-thumb-frame"
                                                    transition={GS_SPRING_GLIDE}
                                                    className="pointer-events-none absolute inset-0 border-2 border-[#191919]"
                                                />
                                            )}
                                        </motion.button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-5">
                        <div className="lg:sticky lg:top-24">
                            {product.category && (
                                <MotionReveal yOffset={10}>
                                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                                        {product.category.name}
                                    </p>
                                </MotionReveal>
                            )}
                            <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase sm:text-3xl">
                                <EditorialTextMask delay={0.05}>{product.name}</EditorialTextMask>
                            </h1>

                            <motion.div
                                key={`${displayedPrice}-${displayedHasPromo}`}
                                initial={{ opacity: 0.5, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.28, ease: GS_EASE }}
                                className="mt-4 flex flex-wrap items-baseline gap-3 tabular-nums"
                            >
                                <span
                                    className={`text-xl font-semibold ${displayedHasPromo ? 'text-[var(--gs-sale)]' : 'text-[var(--gs-ink)]'
                                        }`}
                                >
                                    {formatIDR(displayedPrice)}
                                </span>
                                {displayedHasPromo && displayedOriginalPrice > displayedPrice && (
                                    <>
                                        <span className="text-sm text-[var(--gs-muted)] line-through">
                                            {formatIDR(displayedOriginalPrice)}
                                        </span>
                                        <span className="bg-[#9B332D] px-2 py-0.5 font-display text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
                                            {product.promotion_name || 'SALE'}
                                        </span>
                                    </>
                                )}
                            </motion.div>

                            <MotionReveal delay={0.12} yOffset={12}>
                                <p className="mt-5 text-sm leading-relaxed text-[var(--gs-ink-secondary)]">
                                    {product.description}
                                </p>
                            </MotionReveal>

                            <form onSubmit={handleAddToBag} className="mt-7 space-y-6 border-t border-[var(--gs-border)] pt-6">
                                {uniqueColors.length > 0 && (
                                    <div>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-display font-semibold tracking-[0.14em] uppercase">Warna</span>
                                            <span className="text-[var(--gs-muted)]">{selectedColor}</span>
                                        </div>
                                        <div className="mt-2.5 flex flex-wrap gap-2">
                                            {uniqueColors.map((c) => {
                                                const active = c.name === selectedColor;
                                                return (
                                                    <motion.button
                                                        key={c.name}
                                                        type="button"
                                                        whileHover={{ y: -1 }}
                                                        whileTap={{ scale: 0.94 }}
                                                        transition={GS_SPRING_TACTILE}
                                                        onClick={() => {
                                                            setSelectedColor(c.name);
                                                            setSelectionError(null);
                                                            setQuantity(1);
                                                        }}
                                                        aria-pressed={active}
                                                        className={`relative inline-flex min-h-[44px] items-center gap-2 overflow-hidden border px-3.5 text-xs transition-colors ${active
                                                            ? 'border-[#191919] text-[#F7F6F0]'
                                                            : 'border-[var(--gs-border)] bg-[var(--gs-surface)] text-[var(--gs-ink)] hover:border-[#191919]'
                                                            }`}
                                                    >
                                                        {active && (
                                                            <motion.span
                                                                layoutId="pdp-color-active"
                                                                transition={GS_SPRING_GLIDE}
                                                                className="absolute inset-0 bg-[#191919]"
                                                            />
                                                        )}
                                                        <span
                                                            className="relative z-10 h-3 w-3 border border-white/40"
                                                            style={{ backgroundColor: c.hex }}
                                                        />
                                                        <span className="relative z-10">{c.name}</span>
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-display font-semibold tracking-[0.14em] uppercase">Ukuran</span>
                                        {selectedVariant ? (
                                            <motion.span
                                                key={selectedVariant.id}
                                                initial={{ opacity: 0, x: 6 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ duration: 0.24 }}
                                                className="text-[var(--gs-muted)] tabular-nums"
                                            >
                                                SKU: {selectedVariant.sku} ({selectedVariant.available_stock} tersedia)
                                            </motion.span>
                                        ) : (
                                            <span className="text-[var(--gs-muted)]">Pilih ukuran</span>
                                        )}
                                    </div>

                                    <motion.div
                                        key={`size-grid-${sizeShakeKey}`}
                                        animate={sizeShakeKey > 0 ? { x: [0, -7, 7, -5, 5, -2, 0] } : undefined}
                                        transition={{ duration: 0.4 }}
                                        className="mt-2.5 grid grid-cols-4 gap-2"
                                    >
                                        {variantsForColor.map((variant) => {
                                            const active = variant.size === selectedSize;
                                            const soldOut = variant.available_stock <= 0;
                                            return (
                                                <motion.button
                                                    key={variant.id}
                                                    type="button"
                                                    disabled={soldOut}
                                                    whileHover={soldOut ? undefined : { y: -1 }}
                                                    whileTap={soldOut ? undefined : { scale: 0.93 }}
                                                    transition={GS_SPRING_TACTILE}
                                                    onClick={() => {
                                                        setSelectedSize(variant.size);
                                                        setSelectionError(null);
                                                        setQuantity(1);
                                                    }}
                                                    aria-pressed={active}
                                                    className={`relative min-h-[46px] overflow-hidden border font-display text-xs font-medium tracking-[0.1em] uppercase transition-colors ${soldOut
                                                        ? 'border-[var(--gs-hairline)] bg-[var(--gs-subtle)] text-[var(--gs-muted)] line-through opacity-60'
                                                        : active
                                                            ? 'border-[#191919] text-[#F7F6F0]'
                                                            : 'border-[var(--gs-border)] bg-[var(--gs-surface)] text-[var(--gs-ink)] hover:border-[#191919]'
                                                        }`}
                                                >
                                                    {active && !soldOut && (
                                                        <motion.span
                                                            layoutId="pdp-size-active"
                                                            transition={GS_SPRING_GLIDE}
                                                            className="absolute inset-0 bg-[#191919]"
                                                        />
                                                    )}
                                                    <span className="relative z-10">{variant.size}</span>
                                                </motion.button>
                                            );
                                        })}
                                    </motion.div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="inline-flex items-center border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.84 }}
                                            transition={GS_SPRING_TACTILE}
                                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                            aria-label="Kurangi jumlah"
                                            className="flex h-12 w-11 items-center justify-center hover:bg-[var(--gs-subtle)]"
                                        >
                                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                        </motion.button>
                                        <span className="flex w-10 items-center justify-center text-sm font-medium tabular-nums">
                                            <AnimatedDigit value={quantity} />
                                        </span>
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.84 }}
                                            transition={GS_SPRING_TACTILE}
                                            disabled={selectedVariant ? quantity >= selectedVariant.available_stock : false}
                                            onClick={() =>
                                                setQuantity((q) =>
                                                    selectedVariant ? Math.min(selectedVariant.available_stock, q + 1) : q + 1,
                                                )
                                            }
                                            aria-label="Tambah jumlah"
                                            className="flex h-12 w-11 items-center justify-center hover:bg-[var(--gs-subtle)] disabled:opacity-40"
                                        >
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        </motion.button>
                                    </div>

                                    <MagneticWrap pull={4} className="flex-1">
                                        <button
                                            type="submit"
                                            disabled={
                                                addForm.processing ||
                                                !product.in_stock ||
                                                (selectedVariant !== null && selectedVariant.available_stock <= 0)
                                            }
                                            className="flex min-h-[48px] w-full items-center justify-center bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935] disabled:bg-[#8F8C83]"
                                        >
                                            {!product.in_stock || (selectedVariant && selectedVariant.available_stock <= 0)
                                                ? 'Out of Stock'
                                                : 'Tambah ke Tas'}
                                        </button>
                                    </MagneticWrap>

                                    <motion.button
                                        type="button"
                                        onClick={handleToggleWishlist}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.86 }}
                                        transition={GS_SPRING_TACTILE}
                                        aria-label={product.is_wishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
                                        aria-pressed={product.is_wishlisted}
                                        className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#191919] text-[#191919] transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                                    >
                                        <motion.span
                                            key={`${product.is_wishlisted}-${wishlistPulseKey}`}
                                            initial={wishlistPulseKey > 0 ? { scale: 0.65 } : false}
                                            animate={{ scale: [1, 1.32, 0.92, 1] }}
                                            transition={{ duration: 0.36, ease: GS_EASE }}
                                        >
                                            <Heart
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                                fill={product.is_wishlisted ? 'currentColor' : 'none'}
                                            />
                                        </motion.span>
                                    </motion.button>
                                </div>

                                <AnimatePresence>
                                    {selectionError && (
                                        <motion.p
                                            key="selection-error"
                                            role="alert"
                                            initial={{ opacity: 0, y: -6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -6 }}
                                            transition={{ duration: 0.25, ease: GS_EASE }}
                                            className="text-xs font-medium text-[var(--gs-sale)]"
                                        >
                                            {selectionError}
                                        </motion.p>
                                    )}
                                </AnimatePresence>
                            </form>

                            <div className="mt-8 divide-y divide-[var(--gs-border)] border-y border-[var(--gs-border)]">
                                {product.material && (
                                    <EditorialAccordion title="Material & Perawatan" defaultOpen={true}>
                                        <div className="space-y-2 text-xs leading-relaxed text-[var(--gs-muted)]">
                                            <p>{product.material}</p>
                                            {product.care_text && <p>{product.care_text}</p>}
                                        </div>
                                    </EditorialAccordion>
                                )}

                                {product.size_guide && (
                                    <EditorialAccordion title="Panduan Ukuran">
                                        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--gs-muted)]">
                                            {product.size_guide}
                                        </pre>
                                    </EditorialAccordion>
                                )}

                                <EditorialAccordion title="Pengiriman & Pembayaran">
                                    <p className="text-xs leading-relaxed text-[var(--gs-muted)]">
                                        Tarif ongkos kirim ditentukan berdasarkan zona tujuan saat checkout. Pembayaran diproses secara aman melalui DOKU Checkout (mode Sandbox untuk pengujian portofolio).
                                    </p>
                                </EditorialAccordion>
                            </div>
                        </div>
                    </div>
                </div>

                {relatedProducts.length > 0 && (
                    <section aria-labelledby="heading-related" className="mt-20 pt-12">
                        <HairlineDraw className="mb-12 h-[1px] w-full bg-[var(--gs-border)]" />
                        <h2 id="heading-related" className="mb-6 font-display text-base font-semibold tracking-[0.14em] uppercase">
                            <EditorialTextMask>PRODUK SERUPA DI KATEGORI INI</EditorialTextMask>
                        </h2>
                        <MotionStaggerGrid className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                            {relatedProducts.map((item) => (
                                <MotionStaggerItem key={item.id}>
                                    <ProductCard product={item} />
                                </MotionStaggerItem>
                            ))}
                        </MotionStaggerGrid>
                    </section>
                )}
            </div>
        </StorefrontLayout>
    );
}
