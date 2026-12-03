import { EditorialTextMask, GS_EASE, MagneticWrap } from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { FormEvent } from 'react';

interface RegisterPageProps {
    fromCheckout?: boolean;
}

export default function RegisterPage({ fromCheckout = false }: RegisterPageProps) {
    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/register', {
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    return (
        <StorefrontLayout>
            <Head title="Daftar Akun | GodSpeed." />

            <div className="gs-container px-4 py-12 sm:px-8 lg:py-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, ease: GS_EASE }}
                    className="mx-auto max-w-md border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10"
                >
                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                        GodSpeed. Member
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase">
                        <EditorialTextMask>Daftar Akun</EditorialTextMask>
                    </h1>

                    {fromCheckout && (
                        <div className="mt-4 border border-[#191919] bg-[var(--gs-bg)] p-3.5 text-xs leading-relaxed">
                            <p className="font-semibold text-[#191919]">Buat akun untuk melanjutkan pembelian.</p>
                            <p className="mt-1 text-[var(--gs-muted)]">
                                Isi tas belanja Anda akan otomatis tersimpan dan dibawa langsung ke halaman checkout setelah pendaftaran selesai.
                            </p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label htmlFor="reg-name" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                Nama Lengkap
                            </label>
                            <input
                                id="reg-name"
                                type="text"
                                required
                                autoComplete="name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="Nama lengkap Anda"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                            {form.errors.name && (
                                <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="reg-email" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                Alamat Email
                            </label>
                            <input
                                id="reg-email"
                                type="email"
                                required
                                autoComplete="email"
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
                            <label htmlFor="reg-phone" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                Nomor HP (Opsional)
                            </label>
                            <input
                                id="reg-phone"
                                type="tel"
                                autoComplete="tel"
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                placeholder="08xxxxxxxxxx"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                            {form.errors.phone && (
                                <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                    {form.errors.phone}
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="reg-password" className="block text-xs font-medium tracking-[0.06em] uppercase">
                                Kata Sandi
                            </label>
                            <input
                                id="reg-password"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                            {form.errors.password && (
                                <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                    {form.errors.password}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="reg-password-confirm"
                                className="block text-xs font-medium tracking-[0.06em] uppercase"
                            >
                                Konfirmasi Kata Sandi
                            </label>
                            <input
                                id="reg-password-confirm"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={form.data.password_confirmation}
                                onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                placeholder="Ulangi kata sandi"
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm transition-colors focus:border-[#191919] focus:outline-none"
                            />
                        </div>

                        <MagneticWrap pull={4} className="mt-2 block w-full">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="flex min-h-[48px] w-full items-center justify-center bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935] disabled:opacity-60"
                            >
                                {form.processing ? 'Memproses...' : 'Daftar & Lanjutkan'}
                            </button>
                        </MagneticWrap>
                    </form>

                    <div className="mt-6 border-t border-[var(--gs-hairline)] pt-5 text-center text-xs text-[var(--gs-muted)]">
                        <span>Sudah punya akun? </span>
                        <Link
                            href={fromCheckout ? '/login?intent=checkout' : '/login'}
                            className="font-semibold text-[#191919] underline underline-offset-4"
                        >
                            Masuk
                        </Link>
                    </div>
                </motion.div>
            </div>
        </StorefrontLayout>
    );
}
