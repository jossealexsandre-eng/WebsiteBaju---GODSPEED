import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

export default function ForgotPasswordPage({ status }: { status?: string }) {
    const form = useForm({ email: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/forgot-password');
    };

    return (
        <StorefrontLayout>
            <Head title="Lupa Kata Sandi | GodSpeed." />

            <div className="gs-container px-4 py-12 sm:px-8">
                <div className="mx-auto max-w-md border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10">
                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">Pemulihan Akun</p>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.06em] uppercase">Reset Kata Sandi</h1>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--gs-muted)]">
                        Masukkan alamat email akun Anda. Tautan reset akan dicatat pada log email lokal (atau dikirim melalui SMTP setelah dikonfigurasi).
                    </p>

                    {status && (
                        <p role="status" className="mt-4 border border-[#27533B] bg-[#EEF5F0] p-3 text-xs text-[#27533B]">
                            {status}
                        </p>
                    )}

                    <form onSubmit={submit} className="mt-6 space-y-4">
                        <div>
                            <label htmlFor="fp-email" className="block text-xs font-medium uppercase">Alamat Email</label>
                            <input
                                id="fp-email"
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="mt-1.5 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm"
                            />
                            {form.errors.email && <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.email}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[48px] w-full bg-[#191919] font-display text-xs tracking-[0.16em] text-[#F7F6F0] uppercase"
                        >
                            Kirim Tautan Reset
                        </button>
                    </form>

                    <div className="mt-6 text-center text-xs">
                        <Link href="/login" className="underline underline-offset-4">
                            Kembali ke halaman masuk
                        </Link>
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
