import {
    EditorialTextMask,
    HairlineDraw,
    MagneticWrap,
    MotionReveal,
} from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatIDR } from '@/lib/format';
import { ShippingZoneData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';

interface InfoPageProps {
    page: {
        slug: string;
        eyebrow: string;
        title: string;
        lead: string;
        sections: { heading: string; body: string }[];
    };
    shippingZones: ShippingZoneData[];
}

export default function InfoPage({ page, shippingZones }: InfoPageProps) {
    return (
        <StorefrontLayout>
            <Head title={`${page.title} | GodSpeed.`} />

            <article className="gs-container max-w-4xl px-4 py-12 sm:px-8 lg:py-16">
                <MotionReveal yOffset={10}>
                    <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                        {page.eyebrow}
                    </p>
                </MotionReveal>
                <h1 className="mt-2 font-display text-3xl font-semibold tracking-[0.06em] uppercase sm:text-4xl">
                    <EditorialTextMask delay={0.05}>{page.title}</EditorialTextMask>
                </h1>
                <MotionReveal delay={0.12} yOffset={14}>
                    <p className="mt-5 text-base leading-relaxed text-[var(--gs-ink-secondary)]">{page.lead}</p>
                </MotionReveal>

                <HairlineDraw className="mt-10 h-[1px] w-full bg-[var(--gs-border)]" />

                <div className="space-y-8 pt-8">
                    {page.sections.map((section, idx) => (
                        <MotionReveal key={idx} delay={idx * 0.06} yOffset={16}>
                            <section className="space-y-2.5">
                                <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">
                                    {section.heading}
                                </h2>
                                <p className="text-sm leading-relaxed text-[var(--gs-muted)]">{section.body}</p>
                            </section>
                        </MotionReveal>
                    ))}
                </div>

                {shippingZones.length > 0 && (
                    <MotionReveal delay={0.1} yOffset={18} className="mt-10 border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                        <section>
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Tarif Zona Pengiriman Aktif (Manual Admin)
                            </h2>
                            <div className="mt-4 space-y-6">
                                {shippingZones.map((zone) => (
                                    <div key={zone.id} className="border-t border-[var(--gs-hairline)] pt-4 first:border-t-0 first:pt-0">
                                        <h3 className="text-sm font-semibold">{zone.name}</h3>
                                        <p className="mt-0.5 text-xs text-[var(--gs-muted)]">
                                            Wilayah: {zone.regions_json.join(', ')}
                                        </p>
                                        <ul className="mt-3 divide-y divide-[var(--gs-hairline)] border border-[var(--gs-hairline)]">
                                            {zone.rates.map((rate) => (
                                                <li key={rate.id} className="flex items-center justify-between px-4 py-3 text-xs">
                                                    <span>
                                                        {rate.name} ({rate.estimated_days_min}-{rate.estimated_days_max} hari kerja)
                                                    </span>
                                                    <span className="font-medium tabular-nums">{formatIDR(rate.amount)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </MotionReveal>
                )}

                <div className="mt-12 border-t border-[var(--gs-border)] pt-6">
                    <MagneticWrap pull={5}>
                        <Link
                            href="/shop"
                            className="inline-flex min-h-[44px] items-center justify-center border border-[#191919] px-6 font-display text-xs tracking-[0.14em] uppercase transition-colors hover:bg-[#191919] hover:text-[#F7F6F0]"
                        >
                            Kembali ke Katalog
                        </Link>
                    </MagneticWrap>
                </div>
            </article>
        </StorefrontLayout>
    );
}
