import { AdminLayout } from '@/layouts/AdminLayout';
import { handleImageFallback } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface SiteSectionRow {
    id: number;
    key: string;
    title: string;
    subtitle: string | null;
    body: string | null;
    image_url: string | null;
    cta_label: string | null;
    cta_url: string | null;
    is_active: boolean;
}

function SectionEditorCard({ section }: { section: SiteSectionRow }) {
    const [title, setTitle] = useState(section.title);
    const [subtitle, setSubtitle] = useState(section.subtitle ?? '');
    const [body, setBody] = useState(section.body ?? '');
    const [imageUrl, setImageUrl] = useState(section.image_url ?? '');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [ctaLabel, setCtaLabel] = useState(section.cta_label ?? '');
    const [ctaUrl, setCtaUrl] = useState(section.cta_url ?? '');
    const [isActive, setIsActive] = useState(section.is_active);
    const [saving, setSaving] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        router.post(
            `/admin/content/${section.id}`,
            {
                title,
                subtitle,
                body,
                image_url: imageUrl,
                image_file: imageFile,
                cta_label: ctaLabel,
                cta_url: ctaUrl,
                is_active: isActive ? 1 : 0,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => {
                    setSaving(false);
                    setImageFile(null);
                },
            },
        );
    };

    return (
        <form onSubmit={handleSubmit} className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--gs-hairline)] pb-3">
                <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">{section.key}</h2>
                <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[#191919]" />
                    <span>Tampilkan di Storefront</span>
                </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label htmlFor={`sec-title-${section.id}`} className="block text-xs uppercase">Judul</label>
                    <input id={`sec-title-${section.id}`} required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                </div>
                <div>
                    <label htmlFor={`sec-sub-${section.id}`} className="block text-xs uppercase">Subjudul</label>
                    <input id={`sec-sub-${section.id}`} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor={`sec-body-${section.id}`} className="block text-xs uppercase">Narasi / Teks Tambahan</label>
                    <textarea id={`sec-body-${section.id}`} rows={2} value={body} onChange={(e) => setBody(e.target.value)} className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-2.5 text-xs" />
                </div>
                <div>
                    <label htmlFor={`sec-cta-l-${section.id}`} className="block text-xs uppercase">Label Tombol CTA</label>
                    <input id={`sec-cta-l-${section.id}`} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                </div>
                <div>
                    <label htmlFor={`sec-cta-u-${section.id}`} className="block text-xs uppercase">URL Tujuan CTA</label>
                    <input id={`sec-cta-u-${section.id}`} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="/collections/new-season" className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                </div>
                {section.key !== 'announcement_bar' && (
                    <>
                        <div>
                            <label htmlFor={`sec-img-u-${section.id}`} className="block text-xs uppercase">URL Foto Banner</label>
                            <input id={`sec-img-u-${section.id}`} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="mt-1 min-h-[42px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs" />
                        </div>
                        <div>
                            <label htmlFor={`sec-img-f-${section.id}`} className="block text-xs uppercase">Atau Upload Foto Baru</label>
                            <input id={`sec-img-f-${section.id}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} className="mt-1 w-full text-xs" />
                        </div>
                    </>
                )}
            </div>

            {imageUrl && section.key !== 'announcement_bar' && (
                <div className="aspect-[21/7] max-w-md overflow-hidden border border-[var(--gs-border)] bg-[var(--gs-subtle)]">
                    <img src={imageUrl} alt={title} width={480} height={160} onError={handleImageFallback} className="h-full w-full object-cover" />
                </div>
            )}

            <button type="submit" disabled={saving} className="min-h-[42px] bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase">
                {saving ? 'Menyimpan...' : 'Simpan Konten'}
            </button>
        </form>
    );
}

export default function AdminContentPage({ sections }: { sections: SiteSectionRow[] }) {
    return (
        <AdminLayout
            title="Banner & Konten Storefront"
            subtitle="Perbarui announcement bar, hero utama, dan lookbook editorial tanpa mengubah kode."
        >
            <Head title="Konten & Banner | Admin GodSpeed." />
            <div className="space-y-6">
                {sections.map((section) => (
                    <SectionEditorCard key={section.id} section={section} />
                ))}
            </div>
        </AdminLayout>
    );
}
