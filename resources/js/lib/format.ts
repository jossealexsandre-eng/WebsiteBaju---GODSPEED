export function formatIDR(amount: number): string {
    const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(safe);
}

export function formatDateTimeID(iso: string | null | undefined): string {
    if (!iso) {
        return '-';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
    }).format(d) + ' WIB';
}

export function formatDateID(iso: string | null | undefined): string {
    if (!iso) {
        return '-';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    }).format(d);
}

export function handleImageFallback(event: React.SyntheticEvent<HTMLImageElement>): void {
    const img = event.currentTarget;
    if (img.dataset.fallbackApplied === '1') {
        return;
    }
    img.dataset.fallbackApplied = '1';
    img.src = '/images/fallback-garment.svg';
}

export function orderStatusBadgeClass(status: string): string {
    switch (status) {
        case 'paid':
        case 'delivered':
            return 'border-[#27533B] text-[#27533B] bg-[#EEF5F0]';
        case 'processing':
        case 'shipped':
            return 'border-[#191919] text-[#191919] bg-[#EFECE4]';
        case 'cancelled':
        case 'expired':
            return 'border-[#9B332D] text-[#9B332D] bg-[#FBF1F0]';
        case 'needs_review':
            return 'border-[#9B332D] text-[#FFFFFF] bg-[#9B332D]';
        default:
            return 'border-[#5E5B53] text-[#3A3935] bg-[#F7F6F0]';
    }
}
