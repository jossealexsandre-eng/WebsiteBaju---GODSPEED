import {
    AnimatedDigit,
    EditorialCurtainReveal,
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_GLIDE,
    GS_SPRING_TACTILE,
    GS_VIEWPORT,
    HairlineDraw,
    MagneticWrap,
    MotionReveal,
    MotionStaggerGrid,
    MotionStaggerItem,
    ParallaxFrame,
} from '@/components/motion/GodSpeedMotion';
import { ProductCard } from '@/components/shop/ProductCard';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { handleImageFallback } from '@/lib/format';
import { CategorySummary, ProductCardData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface HomeHeroData {
    title: string;
    subtitle: string | null;
    body: string | null;
    image_url: string;
    mobile_image_url: string;
    cta_label: string | null;
    cta_url: string | null;
    photo_credit: string | null;
}

interface HomeLookbookData {
    title: string;
    subtitle: string | null;
    body: string | null;
    image_url: string;
    secondary_image_url: string | null;
    secondary_alt: string;
    cta_label: string | null;
    cta_url: string | null;
}

interface HomeProps {
    hero: HomeHeroData | null;
    lookbook: HomeLookbookData | null;
    readyToWear: ProductCardData[];
    newArrivals: ProductCardData[];
    categories: CategorySummary[];
    flashSale: {
        id: number;
        name: string;
        banner_text: string | null;
        discount_type: string;
        discount_value: number;
        starts_at: string;
        ends_at: string;
        server_now: string;
        products: ProductCardData[];
    } | null;
}

const HERO_LETTERS = 'GODSPEED'.split('');

function HeroSection({ hero }: { hero: HomeHeroData }) {
    const prefersReduced = useReducedMotion();
    const heroRef = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });

    const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
    const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.09]);
    const contentY = useTransform(scrollYProgress, [0, 1], [0, -64]);
    const contentOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
    const scrollCueOpacity = useTransform(scrollYProgress, [0, 0.16], [1, 0]);

    return (
        <section
            ref={heroRef}
            aria-label="Sorotan koleksi utama"
            className="relative -mt-[68px] h-[100svh] min-h-[580px] w-full overflow-hidden border-b border-[var(--gs-border)] bg-[#121212]"
        >
            <motion.div
                style={prefersReduced ? undefined : { y: bgY, scale: bgScale }}
                className="h-full w-full will-change-transform"
            >
                <motion.img
                    src={hero.image_url}
                    alt="GodSpeed. Editorial Motion Campaign"
                    width={2000}
                    height={1334}
                    fetchPriority="high"
                    onError={handleImageFallback}
                    initial={prefersReduced ? false : { scale: 1.12, opacity: 0.82 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1.25, ease: GS_EASE }}
                    className="h-full w-full object-cover object-center"
                />
            </motion.div>

            {/* Cinema scrim gradient so pure white branding pops with maximum contrast */}
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/55"
            />

            {/* Centered Minimalist Editorial Branding: Kinetic Velocity-Blur GODSPEED & Magnetic CTA */}
            <motion.div
                style={prefersReduced ? undefined : { y: contentY, opacity: contentOpacity }}
                className="absolute inset-0 flex flex-col items-center justify-center px-4 pt-[68px] text-center will-change-transform"
            >
                <h1
                    aria-label="GODSPEED"
                    className="flex flex-wrap items-center justify-center font-['Cinzel',serif] text-4xl leading-none font-normal tracking-[0.24em] text-[#F7F6F0] uppercase select-none drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] [text-shadow:_0_2px_18px_rgba(0,0,0,0.9)] sm:text-6xl sm:font-medium sm:tracking-[0.32em] md:text-7xl lg:text-8xl"
                >
                    {HERO_LETTERS.map((char, idx) => (
                        <motion.span
                            key={`${char}-${idx}`}
                            aria-hidden="true"
                            initial={
                                prefersReduced
                                    ? false
                                    : { opacity: 0, y: 26, filter: 'blur(9px)' }
                            }
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{
                                duration: 0.78,
                                delay: 0.08 + idx * 0.052,
                                ease: GS_EASE,
                            }}
                            className="inline-block"
                        >
                            {char}
                        </motion.span>
                    ))}
                </h1>

                <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.56, ease: GS_EASE }}
                    className="mt-8 sm:mt-10"
                >
                    <MagneticWrap pull={8}>
                        <Link
                            href={hero.cta_url ?? '/shop'}
                            className="group relative inline-flex min-h-[48px] items-center justify-center overflow-hidden border border-[#F7F6F0]/80 bg-transparent px-9 font-display text-xs font-semibold tracking-[0.22em] text-[#F7F6F0] uppercase backdrop-blur-xs transition-all duration-300 hover:border-[#F7F6F0] hover:bg-[#F7F6F0] hover:text-[#191919] hover:shadow-xl"
                        >
                            <span className="relative z-10">{hero.cta_label ?? 'Shop The Collection'}</span>
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[360%]"
                            />
                        </Link>
                    </MagneticWrap>
                </motion.div>
            </motion.div>

            {/* Kinetic editorial scroll indicator with flowing light drop */}
            <motion.div
                style={prefersReduced ? undefined : { opacity: scrollCueOpacity }}
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.85, ease: GS_EASE }}
                className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[#F7F6F0]/75 sm:flex"
            >
                <span className="font-display text-[9px] tracking-[0.25em] uppercase">Scroll</span>
                <div className="relative h-8 w-[1px] overflow-hidden bg-[#F7F6F0]/25">
                    <motion.span
                        animate={prefersReduced ? undefined : { y: ['-100%', '220%'] }}
                        transition={{
                            duration: 1.75,
                            repeat: Infinity,
                            ease: GS_EASE,
                        }}
                        className="absolute inset-x-0 top-0 h-3.5 bg-gradient-to-b from-transparent via-[#F7F6F0] to-transparent"
                    />
                </div>
            </motion.div>
        </section>
    );
}

function FlashCountdown({ endsAt, serverNow }: { endsAt: string; serverNow: string }) {
    const [remainingMs, setRemainingMs] = useState(() => {
        const end = new Date(endsAt).getTime();
        const srv = new Date(serverNow).getTime();
        return Math.max(0, end - srv);
    });

    useEffect(() => {
        const end = new Date(endsAt).getTime();
        const offset = new Date(serverNow).getTime() - Date.now();

        const tick = () => {
            const nowServerAdjusted = Date.now() + offset;
            setRemainingMs(Math.max(0, end - nowServerAdjusted));
        };

        const timer = window.setInterval(tick, 1000);
        return () => window.clearInterval(timer);
    }, [endsAt, serverNow]);

    if (remainingMs <= 0) {
        return <span className="text-xs text-[var(--gs-sale)] uppercase">Periode promo berakhir</span>;
    }

    const totalSec = Math.floor(remainingMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');

    return (
        <div
            aria-label="Hitung mundur promo aktif"
            className="inline-flex items-center gap-2 border border-[#9B332D] bg-[#FBF1F0] px-3 py-1.5 font-display text-xs font-medium tracking-[0.12em] text-[#9B332D] tabular-nums"
        >
            <motion.span
                aria-hidden="true"
                animate={{ opacity: [1, 0.25, 1], scale: [1, 0.8, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="h-1.5 w-1.5 rounded-full bg-[#9B332D]"
            />
            <span>BERAKHIR DALAM</span>
            <span className="inline-flex items-center">
                {days > 0 && (
                    <>
                        <AnimatedDigit value={days} />
                        <span className="mr-1">H</span>
                    </>
                )}
                <AnimatedDigit value={pad(hours)} />
                <span>:</span>
                <AnimatedDigit value={pad(mins)} />
                <span>:</span>
                <AnimatedDigit value={pad(secs)} />
            </span>
        </div>
    );
}

function CategoriesRunwayList({ categories }: { categories: CategorySummary[] }) {
    const [hoveredCatId, setHoveredCatId] = useState<number | null>(null);

    return (
        <ul
            onMouseLeave={() => setHoveredCatId(null)}
            className="border-t border-[var(--gs-ink)]"
        >
            {categories.map((cat, idx) => {
                const isHovered = hoveredCatId === cat.id;
                return (
                    <motion.li
                        key={cat.id}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={GS_VIEWPORT}
                        transition={{ duration: 0.48, delay: idx * 0.06, ease: GS_EASE }}
                        onMouseEnter={() => setHoveredCatId(cat.id)}
                        className="relative border-b border-[var(--gs-border)]"
                    >
                        {isHovered && (
                            <motion.div
                                layoutId="home-category-runway-bg"
                                transition={GS_SPRING_GLIDE}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-[var(--gs-subtle)]"
                            />
                        )}
                        <motion.div whileTap={{ scale: 0.992 }} transition={GS_SPRING_TACTILE} className="relative z-10">
                            <Link
                                href={`/categories/${cat.slug}`}
                                className="group flex min-h-[68px] items-center justify-between gap-4 py-4 sm:min-h-[84px] sm:px-2"
                            >
                                <motion.div
                                    animate={{ x: isHovered ? 10 : 0 }}
                                    transition={GS_SPRING_TACTILE}
                                    className="flex items-baseline gap-3 sm:gap-5"
                                >
                                    <span className="font-display text-2xl font-semibold tracking-[0.06em] uppercase sm:text-4xl">
                                        {cat.name} /
                                    </span>
                                    <span className="hidden text-xs text-[var(--gs-muted)] md:inline">
                                        {cat.description}
                                    </span>
                                </motion.div>

                                <div className="flex shrink-0 items-center gap-4">
                                    <span className="text-xs text-[var(--gs-muted)] tabular-nums">
                                        {cat.product_count ?? 0} item
                                    </span>
                                    <motion.span
                                        animate={{ x: isHovered ? 6 : 0 }}
                                        transition={GS_SPRING_TACTILE}
                                    >
                                        <ArrowRight className="h-4 w-4 text-[var(--gs-ink)]" aria-hidden="true" />
                                    </motion.span>
                                </div>
                            </Link>
                        </motion.div>
                    </motion.li>
                );
            })}
        </ul>
    );
}

function LookbookSection({ lookbook }: { lookbook: HomeLookbookData }) {
    return (
        <section aria-labelledby="heading-lookbook" className="gs-container px-4 pt-16 sm:px-8 lg:pt-24">
            <div className="grid grid-cols-1 gap-6 border border-[var(--gs-border)] bg-[var(--gs-surface)] lg:grid-cols-12 lg:gap-0">
                <EditorialCurtainReveal className="aspect-[4/5] overflow-hidden bg-[var(--gs-subtle)] lg:col-span-7 lg:aspect-auto lg:max-h-[620px] lg:border-r lg:border-[var(--gs-border)]">
                    <ParallaxFrame strength={26} className="h-full w-full">
                        <img
                            src={lookbook.image_url}
                            alt={lookbook.title}
                            width={1200}
                            height={1500}
                            loading="lazy"
                            onError={handleImageFallback}
                            className="h-full w-full object-cover object-[50%_20%]"
                        />
                    </ParallaxFrame>
                </EditorialCurtainReveal>

                <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5 lg:p-12">
                    <div>
                        <MotionReveal yOffset={12}>
                            <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                                Editorial Lookbook
                            </p>
                        </MotionReveal>
                        <h2
                            id="heading-lookbook"
                            className="mt-3 font-display text-2xl font-semibold tracking-[0.06em] uppercase sm:text-3xl"
                        >
                            <EditorialTextMask delay={0.08}>{lookbook.title}</EditorialTextMask>
                        </h2>
                        {lookbook.subtitle && (
                            <MotionReveal delay={0.14} yOffset={14}>
                                <p className="mt-3 text-sm font-medium text-[var(--gs-ink)]">{lookbook.subtitle}</p>
                            </MotionReveal>
                        )}
                        {lookbook.body && (
                            <MotionReveal delay={0.2} yOffset={14}>
                                <p className="mt-3 text-sm leading-relaxed text-[var(--gs-muted)]">{lookbook.body}</p>
                            </MotionReveal>
                        )}
                        {lookbook.cta_label && lookbook.cta_url && (
                            <MotionReveal delay={0.26} yOffset={14} className="mt-7">
                                <MagneticWrap pull={6}>
                                    <Link
                                        href={lookbook.cta_url}
                                        className="inline-flex min-h-[46px] items-center justify-center border border-[#191919] px-6 font-display text-xs font-medium tracking-[0.14em] uppercase transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                                    >
                                        {lookbook.cta_label}
                                    </Link>
                                </MagneticWrap>
                            </MotionReveal>
                        )}
                    </div>

                    {lookbook.secondary_image_url && (
                        <EditorialCurtainReveal
                            delay={0.18}
                            className="mt-8 aspect-[16/10] overflow-hidden border border-[var(--gs-border)] bg-[var(--gs-subtle)]"
                        >
                            <ParallaxFrame strength={16} className="h-full w-full">
                                <img
                                    src={lookbook.secondary_image_url}
                                    alt={lookbook.secondary_alt}
                                    width={800}
                                    height={500}
                                    loading="lazy"
                                    onError={handleImageFallback}
                                    className="h-full w-full object-cover"
                                />
                            </ParallaxFrame>
                        </EditorialCurtainReveal>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function HomePage({ hero, lookbook, readyToWear, newArrivals, categories, flashSale }: HomeProps) {
    return (
        <StorefrontLayout transparentHeader={true}>
            <Head>
                <title>GodSpeed. | Ready-to-Wear Editorial Fashion</title>
                <meta
                    name="description"
                    content="GodSpeed. adalah butik pakaian ready-to-wear independen dengan siluet minimalis, bahan katun berat, dan koleksi musiman terbatas."
                />
            </Head>

            {hero && <HeroSection hero={hero} />}

            <section aria-labelledby="heading-rtw" className="gs-container px-4 pt-14 sm:px-8 lg:pt-20">
                <div className="mb-6">
                    <div className="flex items-baseline justify-between gap-4 pb-4">
                        <h2 id="heading-rtw" className="font-display text-lg font-semibold tracking-[0.14em] uppercase sm:text-xl">
                            <EditorialTextMask>READY-TO-WEAR</EditorialTextMask>
                        </h2>
                        <motion.div whileHover={{ x: 4 }} whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                            <Link
                                href="/shop"
                                className="inline-flex min-h-[44px] items-center gap-1.5 font-display text-xs tracking-[0.14em] text-[var(--gs-ink)] uppercase hover:text-[var(--gs-muted)]"
                            >
                                <span>View All</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </motion.div>
                    </div>
                    <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />
                </div>

                {readyToWear.length === 0 ? (
                    <p className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-8 text-center text-sm text-[var(--gs-muted)]">
                        Belum ada produk unggulan yang aktif di katalog.
                    </p>
                ) : (
                    <MotionStaggerGrid className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                        {readyToWear.map((product) => (
                            <MotionStaggerItem key={product.id}>
                                <ProductCard product={product} />
                            </MotionStaggerItem>
                        ))}
                    </MotionStaggerGrid>
                )}
            </section>

            <section aria-labelledby="heading-categories" className="gs-container px-4 pt-16 sm:px-8 lg:pt-24">
                <div className="mb-4 flex items-baseline justify-between">
                    <h2
                        id="heading-categories"
                        className="font-display text-xs font-semibold tracking-[0.18em] text-[var(--gs-muted)] uppercase"
                    >
                        <EditorialTextMask>CATEGORIES</EditorialTextMask>
                    </h2>
                    <MotionReveal yOffset={8}>
                        <span className="text-xs text-[var(--gs-muted)] tabular-nums">01 / 0{categories.length}</span>
                    </MotionReveal>
                </div>

                <CategoriesRunwayList categories={categories} />
            </section>

            {lookbook && <LookbookSection lookbook={lookbook} />}

            {flashSale && flashSale.products.length > 0 && (
                <section aria-labelledby="heading-flash-sale" className="gs-container px-4 pt-16 sm:px-8 lg:pt-24">
                    <div className="mb-6">
                        <div className="flex flex-col justify-between gap-4 pb-4 sm:flex-row sm:items-end">
                            <div>
                                <MotionReveal yOffset={10}>
                                    <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-[var(--gs-sale)] uppercase">
                                        Promo Aktif Terjadwal Server
                                    </p>
                                </MotionReveal>
                                <h2
                                    id="heading-flash-sale"
                                    className="mt-1 font-display text-lg font-semibold tracking-[0.12em] uppercase sm:text-xl"
                                >
                                    <EditorialTextMask delay={0.05}>{flashSale.name}</EditorialTextMask>
                                </h2>
                                {flashSale.banner_text && (
                                    <MotionReveal delay={0.1} yOffset={10}>
                                        <p className="mt-1 text-xs text-[var(--gs-muted)]">{flashSale.banner_text}</p>
                                    </MotionReveal>
                                )}
                            </div>

                            <MotionReveal delay={0.12} yOffset={10}>
                                <FlashCountdown endsAt={flashSale.ends_at} serverNow={flashSale.server_now} />
                            </MotionReveal>
                        </div>
                        <HairlineDraw className="h-[1px] w-full bg-[#9B332D]/40" />
                    </div>

                    <MotionStaggerGrid className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                        {flashSale.products.map((product) => (
                            <MotionStaggerItem key={product.id}>
                                <ProductCard product={product} />
                            </MotionStaggerItem>
                        ))}
                    </MotionStaggerGrid>
                </section>
            )}

            {newArrivals.length > 0 && (
                <section aria-labelledby="heading-new-arrivals" className="gs-container px-4 pt-16 sm:px-8 lg:pt-24">
                    <div className="mb-6">
                        <div className="flex items-baseline justify-between gap-4 pb-4">
                            <h2 id="heading-new-arrivals" className="font-display text-lg font-semibold tracking-[0.14em] uppercase sm:text-xl">
                                <EditorialTextMask>NEW ARRIVALS</EditorialTextMask>
                            </h2>
                            <motion.div whileHover={{ x: 4 }} whileTap={{ scale: 0.96 }} transition={GS_SPRING_TACTILE}>
                                <Link
                                    href="/collections/new-season"
                                    className="inline-flex min-h-[44px] items-center gap-1.5 font-display text-xs tracking-[0.14em] uppercase hover:text-[var(--gs-muted)]"
                                >
                                    <span>New Season</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                            </motion.div>
                        </div>
                        <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />
                    </div>

                    <MotionStaggerGrid className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                        {newArrivals.map((product) => (
                            <MotionStaggerItem key={product.id}>
                                <ProductCard product={product} />
                            </MotionStaggerItem>
                        ))}
                    </MotionStaggerGrid>
                </section>
            )}
        </StorefrontLayout>
    );
}
