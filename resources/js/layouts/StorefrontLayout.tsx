import { CartDrawer } from '@/components/cart/CartDrawer';
import {
    AnimatedDigit,
    GS_EASE,
    GS_SPRING_DRAWER,
    GS_SPRING_GLIDE,
    GS_SPRING_TACTILE,
    MotionScrollProgress,
    PointerClickRing,
} from '@/components/motion/GodSpeedMotion';
import DoodleCrewFooter, { CrewMember, FooterColumn } from '@/components/ui/doodle-crew-footer';
import { SharedProps } from '@/types/godspeed';
import { Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Search, ShoppingBag, User, X } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useState } from 'react';

interface StorefrontLayoutProps {
    children: ReactNode;
    transparentHeader?: boolean;
}

const DESKTOP_NAV_ITEMS = [
    { href: '/shop', label: 'Shop', isSale: false },
    { href: '/collections/new-season', label: 'New Season', isSale: false },
    { href: '/collections/archive-edit', label: 'Archive', isSale: false },
    { href: '/collections/sale', label: 'Sale', isSale: true },
] as const;

const GODSPEED_FOOTER_CREW: CrewMember[] = [
    { kind: 'yeti', letter: 0, seat: 'front', offset: -0.32, name: 'Bruno', says: 'Jaket berat ini muat buat aku juga, kan?' },
    { kind: 'bird', letter: 1, seat: 'top', offset: 0.02, name: 'Pip', says: 'Drop baru udah rilis! Cek New Season.' },
    { kind: 'mushroom', letter: 2, seat: 'front', offset: 0.12, scale: 0.95, name: 'Morel', says: 'Katun tebal, jatuh rapi, nyaman seharian.' },
    { kind: 'kid', letter: 4, seat: 'top', offset: -0.05, name: 'Juno', says: 'Duduk di atas P, view terbaik di GodSpeed!' },
    { kind: 'ghost', letter: 6, seat: 'behind', offset: 0, name: 'Boo', says: 'Stok Archive cepat habis... jangan telat!' },
    { kind: 'cat', letter: 7, seat: 'front', offset: 0.42, flip: true, name: 'Patch', says: 'Kursor keren. Outfit hari ini udah siap?' },
];

export function StorefrontLayout({ children, transparentHeader = false }: StorefrontLayoutProps) {
    const page = usePage<SharedProps>();
    const { auth, nav, cart, flash, storeMode, dokuEnv } = page.props;
    const currentPath = page.url.split('?')[0];

    const [announcementDismissed, setAnnouncementDismissed] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [scrolled, setScrolled] = useState(false);
    const [hoveredNav, setHoveredNav] = useState<string | null>(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
                setSearchOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        const trimmed = searchTerm.trim();
        setSearchOpen(false);
        router.get('/search', trimmed ? { q: trimmed } : {});
    };

    const cartCount = cart?.item_count ?? 0;

    const activeNavHref =
        hoveredNav ??
        DESKTOP_NAV_ITEMS.find((item) =>
            item.href === '/shop' ? currentPath === '/shop' : currentPath.startsWith(item.href),
        )?.href ??
        null;

    return (
        <div className="flex min-h-screen flex-col bg-[var(--gs-bg)] text-[var(--gs-ink)]">
            <MotionScrollProgress />
            <PointerClickRing />

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#191919] focus:px-4 focus:py-2 focus:text-xs focus:tracking-[0.12em] focus:text-[#F7F6F0] focus:uppercase"
            >
                Lewati ke konten utama
            </a>

            <AnimatePresence initial={false}>
                {nav.announcement && !announcementDismissed && !transparentHeader && (
                    <motion.div
                        key="announcement-bar"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: GS_EASE }}
                        className="overflow-hidden border-b border-[#2E2D2A] bg-[#191919] text-[#F7F6F0]"
                    >
                        <div className="gs-container flex items-center justify-between gap-3 px-4 py-2 sm:px-8">
                            <div className="flex flex-1 flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[11px] tracking-[0.12em] uppercase">
                                <span>{nav.announcement.title}</span>
                                {nav.announcement.cta_label && nav.announcement.cta_url && (
                                    <Link
                                        href={nav.announcement.cta_url}
                                        className="underline underline-offset-4 hover:text-[#DCDAD2]"
                                    >
                                        {nav.announcement.cta_label}
                                    </Link>
                                )}
                            </div>
                            <motion.button
                                type="button"
                                onClick={() => setAnnouncementDismissed(true)}
                                whileHover={{ rotate: 90 }}
                                whileTap={{ scale: 0.85 }}
                                transition={GS_SPRING_TACTILE}
                                aria-label="Tutup pengumuman"
                                className="flex h-8 w-8 shrink-0 items-center justify-center text-[#F7F6F0]/80 hover:text-[#F7F6F0]"
                            >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </motion.button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <header
                className={`sticky top-0 z-40 transition-all duration-300 ${transparentHeader
                    ? scrolled
                        ? 'border-b border-[var(--gs-border)] bg-[#F7F6F0]/85 backdrop-blur-md shadow-2xs'
                        : 'border-b border-transparent bg-transparent backdrop-blur-none'
                    : 'border-b border-[var(--gs-border)] bg-[#F7F6F0]/95 backdrop-blur-xs'
                    }`}
            >
                <div className="gs-container grid h-[68px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
                    <div className="flex items-center gap-1 sm:gap-5">
                        <motion.button
                            type="button"
                            onClick={() => setMobileMenuOpen((v) => !v)}
                            whileTap={{ scale: 0.92 }}
                            transition={GS_SPRING_TACTILE}
                            aria-label="Buka menu navigasi"
                            aria-expanded={mobileMenuOpen}
                            className="inline-flex min-h-[44px] items-center gap-2.5 px-1 text-xs font-medium tracking-[0.12em] uppercase lg:hidden"
                        >
                            <span className="relative flex h-4 w-4 flex-col items-center justify-center" aria-hidden="true">
                                <motion.span
                                    animate={mobileMenuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -4.5 }}
                                    transition={GS_SPRING_TACTILE}
                                    className="absolute h-[1.5px] w-4 bg-current"
                                />
                                <motion.span
                                    animate={mobileMenuOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                                    transition={{ duration: 0.18 }}
                                    className="absolute h-[1.5px] w-4 bg-current"
                                />
                                <motion.span
                                    animate={mobileMenuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 4.5 }}
                                    transition={GS_SPRING_TACTILE}
                                    className="absolute h-[1.5px] w-4 bg-current"
                                />
                            </span>
                            <span className="hidden xs:inline sm:inline">Menu</span>
                        </motion.button>

                        <nav
                            aria-label="Navigasi utama"
                            onMouseLeave={() => setHoveredNav(null)}
                            className="hidden items-center gap-6 lg:flex"
                        >
                            {DESKTOP_NAV_ITEMS.map((item) => {
                                const isActiveOrHovered = activeNavHref === item.href;
                                return (
                                    <motion.div
                                        key={item.href}
                                        onMouseEnter={() => setHoveredNav(item.href)}
                                        whileTap={{ scale: 0.94 }}
                                        transition={GS_SPRING_TACTILE}
                                        className="relative"
                                    >
                                        <Link
                                            href={item.href}
                                            className={`block py-2 font-display text-xs tracking-[0.14em] uppercase transition-colors ${item.isSale
                                                ? 'text-[var(--gs-sale)] hover:opacity-75'
                                                : 'hover:text-[var(--gs-muted)]'
                                                }`}
                                        >
                                            {item.label}
                                        </Link>
                                        {isActiveOrHovered && (
                                            <motion.span
                                                layoutId="desktop-nav-underline"
                                                transition={GS_SPRING_GLIDE}
                                                className={`pointer-events-none absolute right-0 bottom-0.5 left-0 h-[1.5px] ${item.isSale ? 'bg-[var(--gs-sale)]' : 'bg-[#191919]'
                                                    }`}
                                            />
                                        )}
                                    </motion.div>
                                );
                            })}
                        </nav>

                        <motion.button
                            type="button"
                            onClick={() => setSearchOpen((v) => !v)}
                            whileHover={{ y: -1.5 }}
                            whileTap={{ scale: 0.88 }}
                            transition={GS_SPRING_TACTILE}
                            aria-label="Cari katalog produk"
                            aria-expanded={searchOpen}
                            className="flex h-11 w-11 items-center justify-center text-[var(--gs-ink)] transition-colors hover:text-[var(--gs-muted)]"
                        >
                            <Search className="h-4 w-4" aria-hidden="true" strokeWidth={1.6} />
                        </motion.button>
                    </div>

                    <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        transition={GS_SPRING_TACTILE}
                        className="justify-self-center"
                    >
                        <Link
                            href="/"
                            className="inline-flex min-h-[44px] items-center px-2 font-display text-lg font-bold tracking-[0.18em] text-[#191919] uppercase sm:text-xl"
                        >
                            GodSpeed.
                        </Link>
                    </motion.div>

                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                        {auth.user?.role === 'admin' && (
                            <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.94 }} transition={GS_SPRING_TACTILE}>
                                <Link
                                    href="/admin"
                                    className="hidden min-h-[44px] items-center border border-[#191919] px-3 font-display text-[11px] tracking-[0.12em] uppercase transition-colors hover:bg-[#191919] hover:text-[#F7F6F0] md:inline-flex"
                                >
                                    Admin
                                </Link>
                            </motion.div>
                        )}

                        <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.88 }} transition={GS_SPRING_TACTILE}>
                            <Link
                                href={auth.user ? '/account/wishlist' : '/login'}
                                aria-label="Wishlist"
                                className="hidden h-11 w-11 items-center justify-center text-[var(--gs-ink)] transition-colors hover:text-[var(--gs-muted)] sm:flex"
                            >
                                <Heart className="h-4 w-4" aria-hidden="true" strokeWidth={1.6} />
                            </Link>
                        </motion.div>

                        <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.88 }} transition={GS_SPRING_TACTILE}>
                            <Link
                                href={auth.user ? '/account' : '/login'}
                                aria-label={auth.user ? `Akun ${auth.user.name}` : 'Masuk atau daftar akun'}
                                className="flex h-11 w-11 items-center justify-center text-[var(--gs-ink)] transition-colors hover:text-[var(--gs-muted)]"
                            >
                                <User className="h-4 w-4" aria-hidden="true" strokeWidth={1.6} />
                            </Link>
                        </motion.div>

                        <motion.button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            whileHover={{ y: -1.5 }}
                            whileTap={{ scale: 0.9 }}
                            transition={GS_SPRING_TACTILE}
                            aria-label={`Buka tas belanja, ${cartCount} item`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:text-[var(--gs-muted)]"
                        >
                            <motion.span
                                key={`bag-icon-${cartCount}`}
                                initial={cartCount > 0 ? { scale: 1.25, rotate: -10 } : false}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={GS_SPRING_TACTILE}
                            >
                                <ShoppingBag className="h-4 w-4" aria-hidden="true" strokeWidth={1.6} />
                            </motion.span>
                            <span className="inline-flex items-center whitespace-nowrap tabular-nums">
                                (<AnimatedDigit value={cartCount} />)
                            </span>
                        </motion.button>
                    </div>
                </div>

                <AnimatePresence initial={false}>
                    {searchOpen && (
                        <motion.div
                            key="header-search-bar"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: GS_EASE }}
                            className="overflow-hidden border-t border-[var(--gs-border)] bg-[var(--gs-surface)]"
                        >
                            <form onSubmit={handleSearchSubmit} className="gs-container flex items-center gap-3 px-4 py-3 sm:px-8">
                                <label htmlFor="header-search-input" className="sr-only">
                                    Cari pakaian di GodSpeed.
                                </label>
                                <Search className="h-4 w-4 shrink-0 text-[var(--gs-muted)]" aria-hidden="true" />
                                <input
                                    id="header-search-input"
                                    type="search"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Cari kaos, jaket kerja, cargo, denim, atau aksesori..."
                                    autoFocus
                                    className="min-h-[44px] flex-1 bg-transparent text-sm text-[var(--gs-ink)] placeholder:text-[var(--gs-muted)] focus:outline-none"
                                />
                                <motion.button
                                    type="submit"
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.95 }}
                                    transition={GS_SPRING_TACTILE}
                                    className="min-h-[44px] bg-[#191919] px-5 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                                >
                                    Cari
                                </motion.button>
                                <motion.button
                                    type="button"
                                    onClick={() => setSearchOpen(false)}
                                    whileHover={{ rotate: 90 }}
                                    whileTap={{ scale: 0.88 }}
                                    transition={GS_SPRING_TACTILE}
                                    aria-label="Tutup kolom pencarian"
                                    className="flex h-11 w-11 items-center justify-center text-[var(--gs-muted)] hover:text-[var(--gs-ink)]"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </motion.button>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            <AnimatePresence initial={false}>
                {(flash.success || flash.error || flash.warning || (flash.notices && flash.notices.length > 0)) && (
                    <motion.div
                        key={`flash-${flash.success ?? ''}-${flash.error ?? ''}-${flash.warning ?? ''}`}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3, ease: GS_EASE }}
                        className="border-b border-[var(--gs-border)] bg-[var(--gs-surface)]"
                    >
                        <div className="gs-container space-y-1 px-4 py-3 text-xs sm:px-8">
                            {flash.success && (
                                <p role="status" className="font-medium text-[var(--gs-success)]">
                                    {flash.success}
                                </p>
                            )}
                            {flash.warning && (
                                <p role="status" className="font-medium text-[#7A5413]">
                                    {flash.warning}
                                </p>
                            )}
                            {flash.error && (
                                <p role="alert" className="font-medium text-[var(--gs-sale)]">
                                    {flash.error}
                                </p>
                            )}
                            {flash.notices?.map((notice, idx) => (
                                <p key={idx} role="status" className="text-[var(--gs-muted)]">
                                    {notice}
                                </p>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.main
                id="main-content"
                key={currentPath}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.34, ease: GS_EASE }}
                className="flex-1"
            >
                {children}
            </motion.main>

            <DoodleCrewFooter
                wordmark="GODSPEED"
                brand="GodSpeed."
                blurb="Butik pakaian ready-to-wear independen dengan fokus pada proporsi tenang, bahan katun berat, dan kegunaan harian."
                columns={
                    [
                        {
                            title: 'Katalog',
                            links: [
                                { label: 'Shop All', href: '/shop' },
                                ...nav.categories.map((cat) => ({
                                    label: cat.name,
                                    href: `/categories/${cat.slug}`,
                                })),
                            ],
                        },
                        {
                            title: 'Koleksi',
                            links:
                                nav.collections.length > 0
                                    ? nav.collections.map((col) => ({
                                        label: col.name,
                                        href: `/collections/${col.slug}`,
                                    }))
                                    : [
                                        { label: 'New Season', href: '/collections/new-season' },
                                        { label: 'Archive Edit', href: '/collections/archive-edit' },
                                        { label: 'Sale & Archive', href: '/collections/sale' },
                                    ],
                        },
                        {
                            title: 'Studio',
                            links: [
                                { label: 'Tentang GodSpeed.', href: '/about' },
                                { label: 'Pengiriman', href: '/shipping' },
                                { label: 'Kebijakan Retur', href: '/returns' },
                                { label: 'Kontak Studio', href: '/contact' },
                            ],
                        },
                        {
                            title: 'Akun',
                            links: [
                                { label: auth.user ? 'Akun Saya' : 'Masuk', href: auth.user ? '/account' : '/login' },
                                { label: 'Wishlist', href: auth.user ? '/account/wishlist' : '/login' },
                                { label: 'Tas Belanja', href: '/cart' },
                                { label: 'Checkout', href: '/checkout' },
                            ],
                        },
                    ] satisfies FooterColumn[]
                }
                crew={GODSPEED_FOOTER_CREW}
                doodles={['sparkle', 'star', 'flame', 'bolt', 'heart', 'spiral', 'plane', 'star']}
                doodleCount={12}
                palette={{
                    background: '#F7F6F0',
                    ink: '#191919',
                    accent: '#9B332D',
                }}
                fontFamily="'Archivo', 'Arial Black', 'Helvetica Neue', Arial, sans-serif"
                copyright={`© 2026 GodSpeed. Mode ${storeMode} | DOKU ${dokuEnv}. Studio Jakarta Selatan.`}
                legal={[
                    { label: 'Privasi', href: '/privacy' },
                    { label: 'Syarat & Ketentuan', href: '/terms' },
                    { label: 'Pengiriman', href: '/shipping' },
                ]}
                socials={[
                    { label: 'Shop All', href: '/shop' },
                    { label: 'New Season', href: '/collections/new-season' },
                    { label: 'Sale', href: '/collections/sale' },
                ]}
                backToTop={true}
                className="mt-20 border-t border-[var(--gs-border)]"
            />

            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        key="mobile-menu-dialog"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 1, transition: { duration: 0.26 } }}
                        className="fixed inset-0 z-50 flex"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu Navigasi Mobile"
                    >
                        <motion.div
                            initial={{ x: '-100%' }}
                            animate={{ x: 0, transition: GS_SPRING_DRAWER }}
                            exit={{ x: '-100%', transition: { duration: 0.24, ease: GS_EASE } }}
                            drag="x"
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={{ left: 0.35, right: 0.04 }}
                            onDragEnd={(_, info) => {
                                if (info.offset.x < -80 || info.velocity.x < -420) {
                                    setMobileMenuOpen(false);
                                }
                            }}
                            className="relative z-10 flex h-full w-full max-w-xs flex-col border-r border-[var(--gs-border)] bg-[var(--gs-bg)] shadow-2xl"
                        >
                            <div className="flex items-center justify-between border-b border-[var(--gs-border)] px-5 py-4">
                                <span className="font-display text-sm font-bold tracking-[0.18em] uppercase">GodSpeed.</span>
                                <motion.button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    whileHover={{ rotate: 90 }}
                                    whileTap={{ scale: 0.88 }}
                                    transition={GS_SPRING_TACTILE}
                                    aria-label="Tutup menu navigasi"
                                    className="flex h-11 w-11 items-center justify-center"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </motion.button>
                            </div>

                            <nav className="flex-1 overflow-y-auto px-5 py-6">
                                <p className="text-[11px] tracking-[0.14em] text-[var(--gs-muted)] uppercase">Belanja</p>
                                <motion.ul
                                    initial="hidden"
                                    animate="visible"
                                    variants={{
                                        hidden: {},
                                        visible: { transition: { staggerChildren: 0.045, delayChildren: 0.08 } },
                                    }}
                                    className="mt-3 divide-y divide-[var(--gs-hairline)] border-y border-[var(--gs-hairline)]"
                                >
                                    <motion.li
                                        variants={{
                                            hidden: { opacity: 0, x: -16 },
                                            visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: GS_EASE } },
                                        }}
                                    >
                                        <Link
                                            href="/shop"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex min-h-[46px] items-center font-display text-sm tracking-[0.1em] uppercase"
                                        >
                                            Shop All
                                        </Link>
                                    </motion.li>
                                    {nav.categories.map((cat) => (
                                        <motion.li
                                            key={cat.id}
                                            variants={{
                                                hidden: { opacity: 0, x: -16 },
                                                visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: GS_EASE } },
                                            }}
                                        >
                                            <Link
                                                href={`/categories/${cat.slug}`}
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[46px] items-center font-display text-sm tracking-[0.1em] uppercase"
                                            >
                                                {cat.name}
                                            </Link>
                                        </motion.li>
                                    ))}
                                </motion.ul>

                                <p className="mt-7 text-[11px] tracking-[0.14em] text-[var(--gs-muted)] uppercase">Koleksi</p>
                                <ul className="mt-3 space-y-1">
                                    {nav.collections.map((col) => (
                                        <li key={col.id}>
                                            <Link
                                                href={`/collections/${col.slug}`}
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[44px] items-center text-sm text-[var(--gs-ink-secondary)] hover:text-[var(--gs-ink)]"
                                            >
                                                {col.name}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-8 space-y-2 border-t border-[var(--gs-border)] pt-6">
                                    {auth.user ? (
                                        <>
                                            <Link
                                                href="/account"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[44px] items-center text-sm font-medium"
                                            >
                                                Akun Saya ({auth.user.name})
                                            </Link>
                                            <Link
                                                href="/account/wishlist"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[44px] items-center text-sm text-[var(--gs-muted)]"
                                            >
                                                Wishlist
                                            </Link>
                                            {auth.user.role === 'admin' && (
                                                <Link
                                                    href="/admin"
                                                    onClick={() => setMobileMenuOpen(false)}
                                                    className="flex min-h-[44px] items-center font-display text-xs tracking-[0.14em] uppercase underline"
                                                >
                                                    Masuk Panel Admin
                                                </Link>
                                            )}
                                        </>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2">
                                            <Link
                                                href="/login"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[44px] items-center justify-center border border-[#191919] font-display text-xs tracking-[0.12em] uppercase"
                                            >
                                                Masuk
                                            </Link>
                                            <Link
                                                href="/register"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex min-h-[44px] items-center justify-center bg-[#191919] font-display text-xs tracking-[0.12em] text-[#F7F6F0] uppercase"
                                            >
                                                Daftar
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </nav>
                        </motion.div>
                        <motion.button
                            type="button"
                            aria-label="Tutup latar menu"
                            onClick={() => setMobileMenuOpen(false)}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1, transition: { duration: 0.24, ease: GS_EASE } }}
                            exit={{ opacity: 0, transition: { duration: 0.22, ease: GS_EASE } }}
                            className="flex-1 bg-[#191919]/45 backdrop-blur-[2px]"
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} />
        </div>
    );
}
