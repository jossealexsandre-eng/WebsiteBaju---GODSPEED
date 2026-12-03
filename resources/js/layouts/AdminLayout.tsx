import { SharedProps } from '@/types/godspeed';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    FolderTree,
    Image,
    Layers,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    Percent,
    Settings,
    ShoppingCart,
    Ticket,
    Truck,
    Users,
    X,
} from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

interface AdminLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

const navGroups = [
    {
        label: 'Operasional',
        items: [
            { href: '/admin', label: 'Ringkasan', icon: LayoutDashboard, exact: true },
            { href: '/admin/orders', label: 'Pesanan', icon: ShoppingCart },
            { href: '/admin/reports', label: 'Laporan', icon: BarChart3 },
        ],
    },
    {
        label: 'Katalog',
        items: [
            { href: '/admin/products', label: 'Produk & Stok', icon: Package },
            { href: '/admin/categories', label: 'Kategori', icon: FolderTree },
            { href: '/admin/collections', label: 'Koleksi', icon: Layers },
        ],
    },
    {
        label: 'Promosi & Toko',
        items: [
            { href: '/admin/promotions', label: 'Flash Sale & Promo', icon: Percent },
            { href: '/admin/coupons', label: 'Kupon Diskon', icon: Ticket },
            { href: '/admin/shipping', label: 'Ongkir Manual', icon: Truck },
            { href: '/admin/content', label: 'Banner & Konten', icon: Image },
            { href: '/admin/customers', label: 'Pelanggan', icon: Users },
            { href: '/admin/settings', label: 'Pengaturan', icon: Settings },
        ],
    },
];

export function AdminLayout({ title, subtitle, actions, children }: AdminLayoutProps) {
    const { url, props } = usePage<SharedProps>();
    const { auth, flash, dokuEnv, storeMode } = props;
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const isActive = (href: string, exact?: boolean) =>
        exact ? url === href : url === href || url.startsWith(href + '/');

    const renderNavContent = (compact: boolean) => (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center justify-between border-b border-[var(--gs-border)] px-4">
                <Link
                    href="/admin"
                    className="font-display text-sm font-bold tracking-[0.16em] text-[#191919] uppercase"
                >
                    {compact ? 'GS.' : 'GodSpeed. CMS'}
                </Link>
                {!mobileOpen && (
                    <button
                        type="button"
                        onClick={() => setCollapsed((v) => !v)}
                        aria-expanded={!collapsed}
                        aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                        className="hidden h-9 w-9 items-center justify-center border border-transparent text-[var(--gs-muted)] hover:border-[var(--gs-border)] hover:text-[#191919] lg:flex"
                    >
                        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    </button>
                )}
            </div>

            <nav aria-label="Navigasi Admin" className="flex-1 overflow-y-auto py-4">
                {navGroups.map((group) => (
                    <div key={group.label} className="mb-5">
                        {!compact && (
                            <p className="px-4 pb-1.5 text-[10px] font-semibold tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                                {group.label}
                            </p>
                        )}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = isActive(item.href, item.exact);
                                const Icon = item.icon;
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            onClick={() => setMobileOpen(false)}
                                            aria-current={active ? 'page' : undefined}
                                            title={compact ? item.label : undefined}
                                            className={`flex min-h-[44px] items-center gap-3 border-l-2 px-4 text-xs transition-colors ${
                                                active
                                                    ? 'border-l-[#191919] bg-[var(--gs-subtle)] font-semibold text-[#191919]'
                                                    : 'border-l-transparent text-[var(--gs-muted)] hover:bg-[var(--gs-bg)] hover:text-[#191919]'
                                            }`}
                                        >
                                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={1.7} />
                                            {!compact && <span className="truncate">{item.label}</span>}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="border-t border-[var(--gs-border)] p-3 space-y-1">
                <Link
                    href="/"
                    className="flex min-h-[44px] items-center gap-3 px-2 text-xs text-[var(--gs-muted)] hover:bg-[var(--gs-bg)] hover:text-[#191919]"
                >
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!compact && <span>Lihat Storefront</span>}
                </Link>
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-2 text-left text-xs text-[var(--gs-sale)] hover:bg-[#FBF1F0]"
                >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!compact && <span>Keluar</span>}
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-[var(--gs-bg)] text-[var(--gs-ink)]">
            <aside
                className={`hidden shrink-0 border-r border-[var(--gs-border)] bg-[var(--gs-surface)] transition-all lg:block ${
                    collapsed ? 'w-16' : 'w-60'
                }`}
            >
                <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
            </aside>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu Admin">
                    <div className="relative z-10 h-full w-64 border-r border-[var(--gs-border)] bg-[var(--gs-surface)]">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            aria-label="Tutup menu admin"
                            className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {renderNavContent(false)}
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup overlay menu"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 bg-[#191919]/45"
                    />
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--gs-border)] bg-[var(--gs-surface)] px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Buka menu admin"
                            aria-expanded={mobileOpen}
                            className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--gs-border)] px-3 text-xs uppercase lg:hidden"
                        >
                            <Menu className="h-4 w-4" aria-hidden="true" />
                            <span>Menu</span>
                        </button>
                        <span className="border border-[var(--gs-border)] bg-[var(--gs-subtle)] px-2.5 py-1 text-[11px] tracking-[0.1em] uppercase">
                            {storeMode} | DOKU {dokuEnv}
                        </span>
                    </div>

                    <div className="text-right text-xs">
                        <p className="font-medium text-[#191919]">{auth.user?.name}</p>
                        <p className="text-[11px] text-[var(--gs-muted)]">Administrator</p>
                    </div>
                </header>

                {(flash.success || flash.error || flash.warning) && (
                    <div className="border-b border-[var(--gs-border)] bg-[var(--gs-surface)] px-4 py-3 text-xs sm:px-6">
                        {flash.success && <p role="status" className="font-medium text-[var(--gs-success)]">{flash.success}</p>}
                        {flash.warning && <p role="status" className="font-medium text-[#7A5413]">{flash.warning}</p>}
                        {flash.error && <p role="alert" className="font-medium text-[var(--gs-sale)]">{flash.error}</p>}
                    </div>
                )}

                <main className="flex-1 p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto max-w-6xl">
                        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[var(--gs-border)] pb-5 sm:flex-row sm:items-end">
                            <div>
                                <h1 className="font-display text-xl font-semibold tracking-[0.06em] uppercase sm:text-2xl">
                                    {title}
                                </h1>
                                {subtitle && <p className="mt-1 text-xs text-[var(--gs-muted)]">{subtitle}</p>}
                            </div>
                            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                        </div>

                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
