import { AccountLayout } from '@/layouts/AccountLayout';
import { formatDateTimeID, formatIDR, orderStatusBadgeClass } from '@/lib/format';
import { OrderData, SharedProps } from '@/types/godspeed';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEvent } from 'react';

interface AccountIndexProps {
    recentOrders: OrderData[];
    stats: {
        order_count: number;
        address_count: number;
        wishlist_count: number;
    };
}

export default function AccountIndexPage({ recentOrders, stats }: AccountIndexProps) {
    const user = usePage<SharedProps>().props.auth.user!;

    const profileForm = useForm({
        name: user.name,
        email: user.email,
        phone: user.phone ?? '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const saveProfile = (e: FormEvent) => {
        e.preventDefault();
        profileForm.patch('/account/profile', { preserveScroll: true });
    };

    const savePassword = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.patch('/account/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AccountLayout title="Ringkasan & Profil">
            <Head title="Akun Saya | GodSpeed." />

            <div className="space-y-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Link
                        href="/account/orders"
                        className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 hover:border-[#191919]"
                    >
                        <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Total Pesanan</p>
                        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{stats.order_count}</p>
                    </Link>
                    <Link
                        href="/account/addresses"
                        className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 hover:border-[#191919]"
                    >
                        <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Alamat Tersimpan</p>
                        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{stats.address_count}</p>
                    </Link>
                    <Link
                        href="/account/wishlist"
                        className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-5 hover:border-[#191919]"
                    >
                        <p className="text-[11px] tracking-[0.12em] text-[var(--gs-muted)] uppercase">Wishlist</p>
                        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{stats.wishlist_count}</p>
                    </Link>
                </div>

                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                    <div className="flex items-center justify-between border-b border-[var(--gs-hairline)] pb-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Pesanan Terbaru</h2>
                        <Link href="/account/orders" className="text-xs underline underline-offset-4">
                            Lihat Semua
                        </Link>
                    </div>

                    {recentOrders.length === 0 ? (
                        <p className="py-8 text-center text-xs text-[var(--gs-muted)]">
                            Belum ada riwayat pesanan. Mulai berbelanja di katalog GodSpeed.
                        </p>
                    ) : (
                        <ul className="divide-y divide-[var(--gs-hairline)]">
                            {recentOrders.map((order) => (
                                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs">
                                    <div>
                                        <Link
                                            href={`/account/orders/${order.order_number}`}
                                            className="font-display font-semibold hover:underline"
                                        >
                                            {order.order_number}
                                        </Link>
                                        <p className="mt-0.5 text-[var(--gs-muted)]">{formatDateTimeID(order.placed_at)}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className={`border px-2.5 py-0.5 uppercase ${orderStatusBadgeClass(order.status)}`}>
                                            {order.status_label}
                                        </span>
                                        <span className="font-semibold tabular-nums">{formatIDR(order.grand_total)}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <form onSubmit={saveProfile} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Ubah Profil</h2>
                        <div>
                            <label htmlFor="acc-name" className="block text-xs font-medium uppercase">Nama Lengkap</label>
                            <input
                                id="acc-name"
                                type="text"
                                required
                                value={profileForm.data.name}
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {profileForm.errors.name && <p className="mt-1 text-xs text-[var(--gs-sale)]">{profileForm.errors.name}</p>}
                        </div>
                        <div>
                            <label htmlFor="acc-email" className="block text-xs font-medium uppercase">Email</label>
                            <input
                                id="acc-email"
                                type="email"
                                required
                                value={profileForm.data.email}
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {profileForm.errors.email && <p className="mt-1 text-xs text-[var(--gs-sale)]">{profileForm.errors.email}</p>}
                        </div>
                        <div>
                            <label htmlFor="acc-phone" className="block text-xs font-medium uppercase">Nomor HP</label>
                            <input
                                id="acc-phone"
                                type="tel"
                                value={profileForm.data.phone}
                                onChange={(e) => profileForm.setData('phone', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="min-h-[46px] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase hover:bg-[#3A3935]"
                        >
                            Simpan Profil
                        </button>
                    </form>

                    <form onSubmit={savePassword} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Ubah Kata Sandi</h2>
                        <div>
                            <label htmlFor="acc-cur-pw" className="block text-xs font-medium uppercase">Kata Sandi Saat Ini</label>
                            <input
                                id="acc-cur-pw"
                                type="password"
                                required
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {passwordForm.errors.current_password && (
                                <p className="mt-1 text-xs text-[var(--gs-sale)]">{passwordForm.errors.current_password}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="acc-new-pw" className="block text-xs font-medium uppercase">Kata Sandi Baru</label>
                            <input
                                id="acc-new-pw"
                                type="password"
                                required
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                            {passwordForm.errors.password && (
                                <p className="mt-1 text-xs text-[var(--gs-sale)]">{passwordForm.errors.password}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="acc-confirm-pw" className="block text-xs font-medium uppercase">Konfirmasi Kata Sandi Baru</label>
                            <input
                                id="acc-confirm-pw"
                                type="password"
                                required
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="min-h-[46px] border border-[#191919] px-6 font-display text-xs tracking-[0.14em] uppercase hover:bg-[#191919] hover:text-[#F7F6F0]"
                        >
                            Perbarui Kata Sandi
                        </button>
                    </form>
                </div>
            </div>
        </AccountLayout>
    );
}
