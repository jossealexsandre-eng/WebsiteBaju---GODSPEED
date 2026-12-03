import { EditorialTextMask, GS_EASE, MagneticWrap } from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { FormEvent } from 'react';

interface LoginPageProps {
    canResetPassword?: boolean;
    status?: string;
    fromCheckout?: boolean;
}

export default function LoginPage({ canResetPassword = true, status, fromCheckout = false }: LoginPageProps) {
    const form = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/login', {
            onFinish: () => form.reset('password'),
        });
    };

    return (
        <StorefrontLayout>
            <Head title="Masuk Akun | GodSpeed." />

            <div className="gs-container px-4 py-12 sm:px-8 lg:py-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, ease: GS_EASE }}
                    className="mx-auto max-w-md border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10"
                >
                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                        GodSpeed. Account
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase">
                        <EditorialTextMask>Masuk</EditorialTextMask>
                    </h1>

                    {fromCheckout && (
                        <p className="mt-4 border border-[#191919] bg-[var(--gs-bg)] p-3.5 text-xs leading-relaxed">
                            Masuk ke akun Anda untuk melanjutkan checkout. Item di tas belanja akan digabungkan otomatis.
                        </p>
                    )}

                    {status && (
                        <p role="status" className="mt-4 border border-[#27533B] bg-[#EEF5F0] p-3 text-xs text-[#27533B]">
                            {status}
                        </p>
                    )}

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label htmlFor="login-email" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                Alamat Email
                            </label>
                            <input
                                id="login-email"
                                type="email"
                                required
                                autoComplete="username"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                placeholder="nama@email.com"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                            {form.errors.email && (
                                <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                    {form.errors.email}
                                </p>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label htmlFor="login-password" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                    Kata Sandi
                                </label>
                                {canResetPassword && (
                                    <Link
                                        href="/forgot-password"
                                        className="text-xs text-[var(--gs-muted)] underline underline-offset-4 hover:text-[#191919]"
                                    >
                                        Lupa kata sandi?
                                    </Link>
                                )}
                            </div>
                            <input
                                id="login-password"
                                type="password"
                                required
                                autoComplete="current-password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder="Masukkan kata sandi"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                            {form.errors.password && (
                                <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                    {form.errors.password}
                                </p>
                            )}
                        </div>

                        <label className="flex min-h-[44px] items-center gap-2.5 text-xs">
                            <input
                                type="checkbox"
                                checked={form.data.remember}
                                onChange={(e) => form.setData('remember', e.target.checked)}
                                className="h-4 w-4 accent-[#191919]"
                            />
                            <span>Ingat sesi masuk saya</span>
                        </label>

                        <MagneticWrap pull={4} className="block w-full">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="flex min-h-[48px] w-full items-center justify-center bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935] disabled:opacity-60"
                            >
                                {form.processing ? 'Memproses...' : 'Masuk'}
                            </button>
                        </MagneticWrap>
                    </form>

                    <div className="mt-6 border-t border-[var(--gs-hairline)] pt-5 text-center text-xs text-[var(--gs-muted)]">
                        <span>Belum memiliki akun? </span>
                        <Link
                            href={fromCheckout ? '/register?intent=checkout' : '/register'}
                            className="font-semibold text-[#191919] underline underline-offset-4"
                        >
                            Daftar sekarang
                        </Link>
                    </div>
                </motion.div>
            </div>
        </StorefrontLayout>
    );
}
