import {
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_GLIDE,
    GS_SPRING_TACTILE,
    HairlineDraw,
    MotionReveal,
} from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { SharedProps } from '@/types/godspeed';
import { Link, router, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface AccountLayoutProps {
    title: string;
    children: ReactNode;
}

const navItems = [
    { href: '/account', label: 'Ringkasan & Profil' },
    { href: '/account/orders', label: 'Riwayat Pesanan' },
    { href: '/account/addresses', label: 'Alamat Pengiriman' },
    { href: '/account/wishlist', label: 'Wishlist' },
];

export function AccountLayout({ title, children }: AccountLayoutProps) {
    const { url, props } = usePage<SharedProps>();
    const user = props.auth.user;

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <StorefrontLayout>
            <div className="gs-container px-4 py-10 sm:px-8 lg:py-14">
                <div className="pb-6">
                    <MotionReveal yOffset={10}>
                        <p className="text-[11px] tracking-[0.14em] text-[var(--gs-muted)] uppercase">Akun Pelanggan</p>
                    </MotionReveal>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase sm:text-3xl">
                        <EditorialTextMask delay={0.05}>{title}</EditorialTextMask>
                    </h1>
                    {user && (
                        <MotionReveal delay={0.1} yOffset={8}>
                            <p className="mt-1 text-xs text-[var(--gs-muted)]">
                                {user.name} ({user.email})
                            </p>
                        </MotionReveal>
                    )}
                </div>
                <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-3">
                        <nav aria-label="Navigasi akun" className="border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                            <ul className="divide-y divide-[var(--gs-hairline)]">
                                {navItems.map((item) => {
                                    const active =
                                        item.href === '/account'
                                            ? url === '/account'
                                            : url.startsWith(item.href);

                                    return (
                                        <li key={item.href} className="relative">
                                            {active && (
                                                <motion.span
                                                    layoutId="account-nav-bar"
                                                    transition={GS_SPRING_GLIDE}
                                                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[2px] bg-[#191919]"
                                                />
                                            )}
                                            <motion.div whileTap={{ scale: 0.99 }} transition={GS_SPRING_TACTILE}>
                                                <Link
                                                    href={item.href}
                                                    aria-current={active ? 'page' : undefined}
                                                    className={`flex min-h-[46px] items-center px-4 text-xs tracking-[0.1em] uppercase transition-colors ${active
                                                        ? 'bg-[var(--gs-subtle)] font-semibold text-[#191919]'
                                                        : 'text-[var(--gs-muted)] hover:bg-[var(--gs-bg)] hover:text-[#191919]'
                                                        }`}
                                                >
                                                    {item.label}
                                                </Link>
                                            </motion.div>
                                        </li>
                                    );
                                })}
                                <li>
                                    <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.98 }}
                                        transition={GS_SPRING_TACTILE}
                                        onClick={handleLogout}
                                        className="flex min-h-[46px] w-full items-center px-4 text-left text-xs tracking-[0.1em] text-[var(--gs-sale)] uppercase transition-colors hover:bg-[#FBF1F0]"
                                    >
                                        Keluar
                                    </motion.button>
                                </li>
                            </ul>
                        </nav>
                    </aside>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.36, ease: GS_EASE }}
                        className="min-w-0 lg:col-span-9"
                    >
                        {children}
                    </motion.div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
