import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

export default function ResetPasswordPage({ token, email }: { token: string; email: string }) {
    const form = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/reset-password', {
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    return (
        <StorefrontLayout>
            <Head title="Atur Kata Sandi Baru | GodSpeed." />

            <div className="gs-container px-4 py-12 sm:px-8">
                <div className="mx-auto max-w-md border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 sm:p-10">
                    <h1 className="font-display text-2xl font-semibold tracking-[0.06em] uppercase">Kata Sandi Baru</h1>

                    <form onSubmit={submit} className="mt-6 space-y-4">
                        <div>
                            <label htmlFor="rp-email" className="block text-xs uppercase">Email</label>
                            <input id="rp-email" type="email" required value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} className="mt-1 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm" />
                            {form.errors.email && <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.email}</p>}
                        </div>
                        <div>
                            <label htmlFor="rp-pass" className="block text-xs uppercase">Kata Sandi Baru</label>
                            <input id="rp-pass" type="password" required value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} className="mt-1 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm" />
                            {form.errors.password && <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">{form.errors.password}</p>}
                        </div>
                        <div>
                            <label htmlFor="rp-pass-c" className="block text-xs uppercase">Konfirmasi Kata Sandi</label>
                            <input id="rp-pass-c" type="password" required value={form.data.password_confirmation} onChange={(e) => form.setData('password_confirmation', e.target.value)} className="mt-1 min-h-[46px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3.5 text-sm" />
                        </div>
                        <button type="submit" disabled={form.processing} className="min-h-[48px] w-full bg-[#191919] font-display text-xs tracking-[0.16em] text-[#F7F6F0] uppercase">
                            Simpan Kata Sandi Baru
                        </button>
                    </form>
                </div>
            </div>
        </StorefrontLayout>
    );
}
