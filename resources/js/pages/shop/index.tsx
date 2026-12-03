import {
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_DRAWER,
    GS_SPRING_GLIDE,
    GS_SPRING_TACTILE,
    HairlineDraw,
    MotionReveal,
    MotionStaggerGrid,
    MotionStaggerItem,
} from '@/components/motion/GodSpeedMotion';
import { ProductCard } from '@/components/shop/ProductCard';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { CategorySummary, CollectionSummary, ProductCardData } from '@/types/godspeed';
import { Head, Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface PaginatedProducts {
    data: ProductCardData[];
    current_page: number;
    last_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface ShopPageProps {
    heading: string;
    subtitle: string;
    bannerImage: string | null;
    activeCategory: { id: number; name: string; slug: string } | null;
    activeCollection: { id: number; name: string; slug: string } | null;
    products: PaginatedProducts;
    filters: {
        q: string;
        category: string;
        collection: string;
        size: string;
        color: string;
        min_price: number | null;
        max_price: number | null;
        in_stock: boolean;
        sort: string;
    };
    facets: {
        categories: CategorySummary[];
        collections: CollectionSummary[];
        sizes: string[];
        colors: { color: string; color_hex: string | null }[];
    };
}

export default function ShopPage({
    heading,
    subtitle,
    activeCategory,
    activeCollection,
    products,
    filters,
    facets,
}: ShopPageProps) {
    const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
    const [q, setQ] = useState(filters.q);
    const [minPrice, setMinPrice] = useState(filters.min_price ? String(filters.min_price) : '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price ? String(filters.max_price) : '');

    const basePath = activeCategory
        ? `/categories/${activeCategory.slug}`
        : activeCollection
          ? `/collections/${activeCollection.slug}`
          : '/shop';

    const applyFilters = (overrides: Record<string, string | boolean | null | undefined>) => {
        const merged: Record<string, string | boolean | null | undefined> = {
            q: filters.q || undefined,
            category: activeCategory ? undefined : filters.category || undefined,
            collection: activeCollection ? undefined : filters.collection || undefined,
            size: filters.size || undefined,
            color: filters.color || undefined,
            min_price: filters.min_price ? String(filters.min_price) : undefined,
            max_price: filters.max_price ? String(filters.max_price) : undefined,
            in_stock: filters.in_stock ? '1' : undefined,
            sort: filters.sort !== 'newest' ? filters.sort : undefined,
            ...overrides,
        };

        const cleaned: Record<string, string> = {};
        Object.entries(merged).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '' && v !== false) {
                cleaned[k] = v === true ? '1' : String(v);
            }
        });

        router.get(basePath, cleaned, { preserveState: true, preserveScroll: false });
    };

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        setMobileFilterOpen(false);
        applyFilters({
            q: q.trim() || undefined,
            min_price: minPrice.trim() || undefined,
            max_price: maxPrice.trim() || undefined,
        });
    };

    const hasActiveFilters = Boolean(
        filters.q ||
            (!activeCategory && filters.category) ||
            (!activeCollection && filters.collection) ||
            filters.size ||
            filters.color ||
            filters.min_price ||
            filters.max_price ||
            filters.in_stock,
    );

    const resetAllFilters = () => {
        setQ('');
        setMinPrice('');
        setMaxPrice('');
        setMobileFilterOpen(false);
        router.get(basePath);
    };

    const renderFilterControls = (scope: 'desktop' | 'mobile') => (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--gs-border)] pb-3">
                <span className="font-display text-[11px] font-semibold tracking-[0.16em] text-[var(--gs-ink)] uppercase">
                    Filter
                </span>
                <AnimatePresence>
                    {hasActiveFilters && (
                        <motion.button
                            key="reset-btn"
                            type="button"
                            initial={{ opacity: 0, x: 6 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 6 }}
                            whileTap={{ scale: 0.92 }}
                            transition={GS_SPRING_TACTILE}
                            onClick={resetAllFilters}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--gs-muted)] transition-colors hover:text-[#191919]"
                        >
                            <RotateCcw className="h-3 w-3" />
                            <span>Reset</span>
                        </motion.button>
                    )}
                </AnimatePresence>
            </div>

            {/* 1. Pencarian Minimalist */}
            <form onSubmit={handleFormSubmit} className="space-y-2">
                <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--gs-muted)]" />
                    <input
                        id={`${scope}-catalog-search`}
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Cari pakaian atau bahan..."
                        className="h-10 w-full border border-[var(--gs-border)] bg-[var(--gs-surface)] pr-8 pl-9 text-xs text-[var(--gs-ink)] placeholder:text-[var(--gs-muted)] transition-colors focus:border-[#191919] focus:outline-none"
                    />
                    {q && (
                        <motion.button
                            type="button"
                            whileTap={{ scale: 0.84 }}
                            onClick={() => {
                                setQ('');
                                applyFilters({ q: undefined });
                            }}
                            className="absolute right-2.5 text-[var(--gs-muted)] hover:text-[#191919]"
                            aria-label="Hapus kata kunci"
                        >
                            <X className="h-3.5 w-3.5" />
                        </motion.button>
                    )}
                </div>
            </form>

            {/* 2. Kategori (Clean Editorial Navigation with shared-layout active dot) */}
            {!activeCategory && (
                <div className="border-b border-[var(--gs-hairline)] pb-5">
                    <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-display text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                            Kategori
                        </span>
                        {filters.category && (
                            <button
                                type="button"
                                onClick={() => applyFilters({ category: undefined })}
                                className="text-[10px] text-[var(--gs-muted)] hover:text-[#191919]"
                            >
                                Hapus
                            </button>
                        )}
                    </div>
                    <ul className="space-y-1 text-xs">
                        <li>
                            <motion.button
                                type="button"
                                whileHover={{ x: 3 }}
                                whileTap={{ scale: 0.98 }}
                                transition={GS_SPRING_TACTILE}
                                onClick={() => applyFilters({ category: undefined })}
                                className={`flex w-full items-center justify-between py-1 transition-colors ${
                                    !filters.category
                                        ? 'font-medium text-[#191919]'
                                        : 'text-[var(--gs-muted)] hover:text-[#191919]'
                                }`}
                            >
                                <span>Semua Kategori</span>
                                {!filters.category && (
                                    <motion.span
                                        layoutId={`${scope}-shop-cat-dot`}
                                        transition={GS_SPRING_GLIDE}
                                        className="h-1.5 w-1.5 rounded-full bg-[#191919]"
                                    />
                                )}
                            </motion.button>
                        </li>
                        {facets.categories.map((cat) => {
                            const active = filters.category === cat.slug;
                            return (
                                <li key={cat.id}>
                                    <motion.button
                                        type="button"
                                        whileHover={{ x: 3 }}
                                        whileTap={{ scale: 0.98 }}
                                        transition={GS_SPRING_TACTILE}
                                        onClick={() => applyFilters({ category: active ? undefined : cat.slug })}
                                        className={`flex w-full items-center justify-between py-1 transition-colors ${
                                            active
                                                ? 'font-medium text-[#191919]'
                                                : 'text-[var(--gs-muted)] hover:text-[#191919]'
                                        }`}
                                    >
                                        <span>{cat.name}</span>
                                        {active && (
                                            <motion.span
                                                layoutId={`${scope}-shop-cat-dot`}
                                                transition={GS_SPRING_GLIDE}
                                                className="h-1.5 w-1.5 rounded-full bg-[#191919]"
                                            />
                                        )}
                                    </motion.button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {/* 3. Koleksi */}
            {!activeCollection && (
                <div className="border-b border-[var(--gs-hairline)] pb-5">
                    <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-display text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                            Koleksi
                        </span>
                        {filters.collection && (
                            <button
                                type="button"
                                onClick={() => applyFilters({ collection: undefined })}
                                className="text-[10px] text-[var(--gs-muted)] hover:text-[#191919]"
                            >
                                Hapus
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {facets.collections.map((col) => {
                            const active = filters.collection === col.slug;
                            return (
                                <motion.button
                                    key={col.id}
                                    type="button"
                                    whileHover={{ y: -1 }}
                                    whileTap={{ scale: 0.93 }}
                                    transition={GS_SPRING_TACTILE}
                                    onClick={() => applyFilters({ collection: active ? undefined : col.slug })}
                                    className={`relative h-7 overflow-hidden border px-2.5 text-[11px] tracking-[0.02em] transition-colors ${
                                        active
                                            ? 'border-[#191919] font-medium text-[#F7F6F0]'
                                            : 'border-[var(--gs-border)] bg-[var(--gs-surface)] text-[var(--gs-muted)] hover:border-[#191919] hover:text-[#191919]'
                                    }`}
                                >
                                    {active && (
                                        <motion.span
                                            layoutId={`${scope}-shop-col-bg`}
                                            transition={GS_SPRING_GLIDE}
                                            className="absolute inset-0 bg-[#191919]"
                                        />
                                    )}
                                    <span className="relative z-10">{col.name}</span>
                                </motion.button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 4. Ukuran */}
            <div className="border-b border-[var(--gs-hairline)] pb-5">
                <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-display text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                        Ukuran
                    </span>
                    {filters.size && (
                        <button
                            type="button"
                            onClick={() => applyFilters({ size: undefined })}
                            className="text-[10px] text-[var(--gs-muted)] hover:text-[#191919]"
                        >
                            Hapus ({filters.size})
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                    {facets.sizes.map((size) => {
                        const active = filters.size === size;
                        return (
                            <motion.button
                                key={size}
                                type="button"
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.92 }}
                                transition={GS_SPRING_TACTILE}
                                onClick={() => applyFilters({ size: active ? undefined : size })}
                                className={`relative flex h-8 items-center justify-center overflow-hidden border font-mono text-[11px] transition-colors ${
                                    active
                                        ? 'border-[#191919] font-semibold text-[#F7F6F0]'
                                        : 'border-[var(--gs-border)] bg-[var(--gs-surface)] text-[var(--gs-ink)] hover:border-[#191919]'
                                }`}
                            >
                                {active && (
                                    <motion.span
                                        layoutId={`${scope}-shop-size-bg`}
                                        transition={GS_SPRING_GLIDE}
                                        className="absolute inset-0 bg-[#191919]"
                                    />
                                )}
                                <span className="relative z-10">{size}</span>
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            {/* 5. Warna (Minimalist Color Swatches Palette) */}
            <div className="border-b border-[var(--gs-hairline)] pb-5">
                <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="font-display text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                            Warna
                        </span>
                        {filters.color && (
                            <span className="text-[11px] font-medium text-[#191919]">· {filters.color}</span>
                        )}
                    </div>
                    {filters.color && (
                        <button
                            type="button"
                            onClick={() => applyFilters({ color: undefined })}
                            className="text-[10px] text-[var(--gs-muted)] hover:text-[#191919]"
                        >
                            Hapus
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-6 gap-2 pt-1">
                    {facets.colors.map((c) => {
                        const active = filters.color === c.color;
                        return (
                            <motion.button
                                key={c.color}
                                type="button"
                                title={c.color}
                                aria-label={`Warna ${c.color}`}
                                whileHover={{ scale: 1.16 }}
                                whileTap={{ scale: 0.86 }}
                                transition={GS_SPRING_TACTILE}
                                onClick={() => applyFilters({ color: active ? undefined : c.color })}
                                className={`group relative flex h-7 w-7 items-center justify-center rounded-full focus:outline-none ${
                                    active
                                        ? 'ring-1.5 ring-[#191919] ring-offset-2'
                                        : 'ring-offset-1 hover:ring-1 hover:ring-[var(--gs-border)]'
                                }`}
                            >
                                <span
                                    className="h-full w-full rounded-full border border-black/15 shadow-2xs"
                                    style={{ backgroundColor: c.color_hex ?? '#191919' }}
                                />
                                <AnimatePresence>
                                    {active && (
                                        <motion.span
                                            initial={{ scale: 0, rotate: -35 }}
                                            animate={{ scale: 1, rotate: 0 }}
                                            exit={{ scale: 0 }}
                                            transition={GS_SPRING_TACTILE}
                                            className="absolute inset-0 flex items-center justify-center text-white drop-shadow-xs"
                                        >
                                            <Check
                                                className="h-3.5 w-3.5 stroke-[2.5]"
                                                style={{
                                                    filter: ['White', 'Cream', 'Natural', 'Off White', 'Sand', 'Stone'].includes(
                                                        c.color,
                                                    )
                                                        ? 'invert(1)'
                                                        : 'none',
                                                }}
                                            />
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            {/* 6. Rentang Harga */}
            <div className="border-b border-[var(--gs-hairline)] pb-5">
                <p className="mb-2.5 font-display text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                    Rentang Harga (IDR)
                </p>
                <form onSubmit={handleFormSubmit} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label htmlFor={`${scope}-min-price`} className="sr-only">
                                Harga minimum
                            </label>
                            <input
                                id={`${scope}-min-price`}
                                type="number"
                                min={0}
                                step={50000}
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                placeholder="Min Rp"
                                className="h-9 w-full border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 text-xs tabular-nums focus:border-[#191919] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label htmlFor={`${scope}-max-price`} className="sr-only">
                                Harga maksimum
                            </label>
                            <input
                                id={`${scope}-max-price`}
                                type="number"
                                min={0}
                                step={50000}
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                placeholder="Max Rp"
                                className="h-9 w-full border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 text-xs tabular-nums focus:border-[#191919] focus:outline-none"
                            />
                        </div>
                    </div>
                    <motion.button
                        type="submit"
                        whileTap={{ scale: 0.96 }}
                        transition={GS_SPRING_TACTILE}
                        className="h-8 w-full border border-[#191919] font-display text-[10px] tracking-[0.14em] uppercase transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                    >
                        Terapkan
                    </motion.button>
                </form>
            </div>

            {/* 7. Ketersediaan */}
            <div className="pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--gs-muted)] transition-colors hover:text-[#191919]">
                    <input
                        type="checkbox"
                        checked={filters.in_stock}
                        onChange={(e) => applyFilters({ in_stock: e.target.checked ? '1' : undefined })}
                        className="h-3.5 w-3.5 rounded-none accent-[#191919]"
                    />
                    <span>Hanya produk tersedia</span>
                </label>
            </div>
        </div>
    );

    const gridSignature = `${filters.q}|${filters.category}|${filters.collection}|${filters.size}|${filters.color}|${filters.min_price}|${filters.max_price}|${filters.in_stock}|${filters.sort}|${products.current_page}`;

    return (
        <StorefrontLayout>
            <Head title={`${heading} | GodSpeed.`} />

            <div className="gs-container px-4 py-10 sm:px-8 lg:py-14">
                <div className="pb-6">
                    <MotionReveal yOffset={10}>
                        <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                            Katalog GodSpeed.
                        </p>
                    </MotionReveal>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.08em] uppercase sm:text-4xl">
                        <EditorialTextMask delay={0.06}>{heading}</EditorialTextMask>
                    </h1>
                    <MotionReveal delay={0.12} yOffset={12}>
                        <p className="mt-2 max-w-2xl text-sm text-[var(--gs-muted)]">{subtitle}</p>
                    </MotionReveal>
                </div>
                <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gs-hairline)] pb-4">
                    <div className="flex items-center gap-3">
                        <motion.button
                            type="button"
                            onClick={() => setMobileFilterOpen(true)}
                            whileTap={{ scale: 0.94 }}
                            transition={GS_SPRING_TACTILE}
                            className="inline-flex min-h-[44px] items-center gap-2 border border-[#191919] px-4 font-display text-xs tracking-[0.12em] uppercase lg:hidden"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Filter</span>
                        </motion.button>
                        <p className="text-xs text-[var(--gs-muted)] tabular-nums">
                            Menampilkan {products.data.length} dari {products.total} produk
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <label htmlFor="catalog-sort" className="text-xs text-[var(--gs-muted)]">
                            Urutkan:
                        </label>
                        <select
                            id="catalog-sort"
                            value={filters.sort}
                            onChange={(e) => applyFilters({ sort: e.target.value })}
                            className="min-h-[44px] border border-[var(--gs-border)] bg-[var(--gs-surface)] px-3 text-xs text-[var(--gs-ink)]"
                        >
                            <option value="newest">Terbaru</option>
                            <option value="price_asc">Harga: Terendah ke Tertinggi</option>
                            <option value="price_desc">Harga: Tertinggi ke Terendah</option>
                        </select>
                    </div>
                </div>

                <AnimatePresence initial={false}>
                    {hasActiveFilters && (
                        <motion.div
                            key="active-filter-chips"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28, ease: GS_EASE }}
                            className="overflow-hidden border-b border-[var(--gs-hairline)]"
                        >
                            <motion.div layout className="flex flex-wrap items-center gap-2 py-4">
                                <span className="text-[11px] font-medium tracking-wide text-[var(--gs-muted)] uppercase">
                                    Filter aktif:
                                </span>
                                <AnimatePresence mode="popLayout">
                                    {filters.q && (
                                        <motion.button
                                            key="chip-q"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => {
                                                setQ('');
                                                applyFilters({ q: undefined });
                                            }}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>"{filters.q}"</span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {!activeCategory && filters.category && (
                                        <motion.button
                                            key="chip-cat"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => applyFilters({ category: undefined })}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>
                                                {facets.categories.find((c) => c.slug === filters.category)?.name ??
                                                    filters.category}
                                            </span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {!activeCollection && filters.collection && (
                                        <motion.button
                                            key="chip-col"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => applyFilters({ collection: undefined })}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>
                                                {facets.collections.find((c) => c.slug === filters.collection)?.name ??
                                                    filters.collection}
                                            </span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {filters.size && (
                                        <motion.button
                                            key="chip-size"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => applyFilters({ size: undefined })}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>Ukuran: {filters.size}</span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {filters.color && (
                                        <motion.button
                                            key="chip-color"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => applyFilters({ color: undefined })}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>Warna: {filters.color}</span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {(filters.min_price || filters.max_price) && (
                                        <motion.button
                                            key="chip-price"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => {
                                                setMinPrice('');
                                                setMaxPrice('');
                                                applyFilters({ min_price: undefined, max_price: undefined });
                                            }}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>
                                                Harga:{' '}
                                                {filters.min_price
                                                    ? `Rp ${Number(filters.min_price).toLocaleString('id-ID')}`
                                                    : '0'}{' '}
                                                -{' '}
                                                {filters.max_price
                                                    ? `Rp ${Number(filters.max_price).toLocaleString('id-ID')}`
                                                    : 'Maks'}
                                            </span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                    {filters.in_stock && (
                                        <motion.button
                                            key="chip-stock"
                                            layout
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            whileTap={{ scale: 0.92 }}
                                            transition={GS_SPRING_TACTILE}
                                            type="button"
                                            onClick={() => applyFilters({ in_stock: undefined })}
                                            className="inline-flex items-center gap-1.5 border border-[var(--gs-border)] bg-[var(--gs-surface)] px-2.5 py-1 text-xs text-[var(--gs-ink)] hover:border-[#191919]"
                                        >
                                            <span>Tersedia saja</span>
                                            <X className="h-3 w-3" />
                                        </motion.button>
                                    )}
                                </AnimatePresence>
                                <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.94 }}
                                    onClick={resetAllFilters}
                                    className="ml-1 text-xs text-[var(--gs-muted)] underline hover:text-[#191919]"
                                >
                                    Reset Semua
                                </motion.button>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="hidden lg:col-span-3 lg:block">{renderFilterControls('desktop')}</aside>

                    <div className="lg:col-span-9">
                        {products.data.length === 0 ? (
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, ease: GS_EASE }}
                                className="border border-[var(--gs-border)] bg-[var(--gs-surface)] px-6 py-16 text-center"
                            >
                                <p className="font-display text-sm font-medium tracking-[0.1em] uppercase">
                                    Tidak ada pakaian yang cocok dengan filter Anda.
                                </p>
                                <p className="mt-2 text-xs text-[var(--gs-muted)]">
                                    Coba ubah kata kunci pencarian atau hapus beberapa filter aktif.
                                </p>
                                {hasActiveFilters && (
                                    <motion.button
                                        type="button"
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.95 }}
                                        transition={GS_SPRING_TACTILE}
                                        onClick={resetAllFilters}
                                        className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                                    >
                                        Reset Semua Filter
                                    </motion.button>
                                )}
                            </motion.div>
                        ) : (
                            <>
                                <MotionStaggerGrid
                                    key={gridSignature}
                                    className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3"
                                >
                                    {products.data.map((product) => (
                                        <MotionStaggerItem key={product.id}>
                                            <ProductCard product={product} />
                                        </MotionStaggerItem>
                                    ))}
                                </MotionStaggerGrid>

                                {products.last_page > 1 && (
                                    <nav aria-label="Paginasi katalog" className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
                                        {products.links.map((link, idx) =>
                                            link.url ? (
                                                <motion.div
                                                    key={idx}
                                                    whileHover={{ y: -1.5 }}
                                                    whileTap={{ scale: 0.92 }}
                                                    transition={GS_SPRING_TACTILE}
                                                >
                                                    <Link
                                                        href={link.url}
                                                        preserveScroll
                                                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center border px-3 text-xs ${
                                                            link.active
                                                                ? 'border-[#191919] bg-[#191919] text-[#F7F6F0]'
                                                                : 'border-[var(--gs-border)] bg-[var(--gs-surface)] text-[var(--gs-ink)] hover:border-[#191919]'
                                                        }`}
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                </motion.div>
                                            ) : (
                                                <span
                                                    key={idx}
                                                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--gs-hairline)] px-3 text-xs text-[var(--gs-muted)] opacity-50"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            ),
                                        )}
                                    </nav>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {mobileFilterOpen && (
                    <motion.div
                        key="mobile-filter-dialog"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 1, transition: { duration: 0.26 } }}
                        className="fixed inset-0 z-50 flex lg:hidden"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Filter Katalog"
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
                                    setMobileFilterOpen(false);
                                }
                            }}
                            className="relative z-10 flex h-full w-full max-w-xs flex-col border-r border-[var(--gs-border)] bg-[var(--gs-bg)] shadow-2xl"
                        >
                            <div className="flex items-center justify-between border-b border-[var(--gs-border)] px-5 py-4">
                                <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Filter Katalog</h2>
                                <motion.button
                                    type="button"
                                    onClick={() => setMobileFilterOpen(false)}
                                    whileHover={{ rotate: 90 }}
                                    whileTap={{ scale: 0.88 }}
                                    transition={GS_SPRING_TACTILE}
                                    aria-label="Tutup panel filter"
                                    className="flex h-11 w-11 items-center justify-center"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </motion.button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-5">{renderFilterControls('mobile')}</div>
                        </motion.div>
                        <motion.button
                            type="button"
                            aria-label="Tutup latar filter"
                            onClick={() => setMobileFilterOpen(false)}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1, transition: { duration: 0.24, ease: GS_EASE } }}
                            exit={{ opacity: 0, transition: { duration: 0.22, ease: GS_EASE } }}
                            className="flex-1 bg-[#191919]/45 backdrop-blur-[2px]"
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </StorefrontLayout>
    );
}
