import { AdminLayout } from '@/layouts/AdminLayout';
import { formatDateTimeID } from '@/lib/format';
import { Head } from '@inertiajs/react';

interface AdminSettingsProps {
    environment: {
        app_env: string;
        app_timezone: string;
        store_mode: string;
        reservation_ttl_minutes: number;
        doku_env: string;
        doku_configured: boolean;
        doku_notification_url: string;
        mail_mailer: string;
        db_connection: string;
        db_database: string;
    };
    recentAudits: {
        id: number;
        action: string;
        entity_type: string;
        entity_id: number | null;
        created_at: string;
        actor: { id: number; name: string; email: string } | null;
    }[];
}

export default function AdminSettingsPage({ environment, recentAudits }: AdminSettingsProps) {
    return (
        <AdminLayout
            title="Pengaturan & Status Sistem"
            subtitle="Ringkasan konfigurasi server (tanpa menampilkan kunci rahasia atau kredensial)."
        >
            <Head title="Pengaturan | Admin GodSpeed." />

            <div className="space-y-8">
                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 text-xs">
                    <h2 className="font-display font-semibold tracking-[0.14em] uppercase">Diagnostik Lingkungan Server</h2>
                    <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">Database Aktif</dt>
                            <dd className="mt-1 font-medium">{environment.db_connection} ({environment.db_database})</dd>
                        </div>
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">Mode Toko &amp; Zona Waktu</dt>
                            <dd className="mt-1 font-medium uppercase">{environment.store_mode} | {environment.app_timezone}</dd>
                        </div>
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">DOKU Checkout Environment</dt>
                            <dd className="mt-1 font-medium uppercase">
                                {environment.doku_env} ({environment.doku_configured ? 'Kredensial Terpasang' : 'Belum Dikonfigurasi di .env'})
                            </dd>
                        </div>
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">DOKU Notification URL</dt>
                            <dd className="mt-1 break-all font-medium">{environment.doku_notification_url}</dd>
                        </div>
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">TTL Reservasi Stok</dt>
                            <dd className="mt-1 font-medium">{environment.reservation_ttl_minutes} menit</dd>
                        </div>
                        <div className="border border-[var(--gs-hairline)] p-3.5">
                            <dt className="text-[11px] uppercase text-[var(--gs-muted)]">Driver Email</dt>
                            <dd className="mt-1 font-medium uppercase">{environment.mail_mailer}</dd>
                        </div>
                    </dl>
                </section>

                <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)]">
                    <div className="border-b border-[var(--gs-border)] px-5 py-4">
                        <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">Log Audit Admin Terbaru</h2>
                    </div>
                    {recentAudits.length === 0 ? (
                        <p className="p-8 text-center text-xs text-[var(--gs-muted)]">Belum ada aktivitas audit yang tercatat.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[var(--gs-hairline)] bg-[var(--gs-bg)] text-[11px] uppercase text-[var(--gs-muted)]">
                                    <tr>
                                        <th className="px-4 py-2.5">Waktu</th>
                                        <th className="px-4 py-2.5">Aktor</th>
                                        <th className="px-4 py-2.5">Aksi</th>
                                        <th className="px-4 py-2.5">Entitas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--gs-hairline)]">
                                    {recentAudits.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-2.5 text-[var(--gs-muted)]">{formatDateTimeID(log.created_at)}</td>
                                            <td className="px-4 py-2.5">{log.actor?.email ?? 'System'}</td>
                                            <td className="px-4 py-2.5 font-medium">{log.action}</td>
                                            <td className="px-4 py-2.5 text-[var(--gs-muted)]">
                                                {log.entity_type.split('\\').pop()} #{log.entity_id ?? '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
