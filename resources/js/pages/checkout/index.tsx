import {
    EditorialTextMask,
    GS_EASE,
    GS_SPRING_TACTILE,
    HairlineDraw,
    MagneticWrap,
    MotionReveal,
} from '@/components/motion/GodSpeedMotion';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { formatIDR, handleImageFallback } from '@/lib/format';
import { AddressData, CartPayload, ShippingZoneData } from '@/types/godspeed';
import { Head, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useState } from 'react';

interface CheckoutPageProps {
    cartData: CartPayload;
    addresses: AddressData[];
    shippingZones: ShippingZoneData[];
    dokuConfigured: boolean;
    dokuEnv: string;
}

export default function CheckoutPage({
    cartData,
    addresses,
    shippingZones,
    dokuConfigured,
    dokuEnv,
}: CheckoutPageProps) {
    const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0] ?? null;
    const allRates = useMemo(() => shippingZones.flatMap((z) => z.rates), [shippingZones]);
    const defaultRate = allRates[0] ?? null;

    const [useNewAddress, setUseNewAddress] = useState(addresses.length === 0);
    const [couponInput, setCouponInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
    const [couponMessage, setCouponMessage] = useState<string | null>(null);
    const [previewing, setPreviewing] = useState(false);

    const [totals, setTotals] = useState({
        subtotal: cartData.subtotal,
        promo_discount: cartData.promo_discount,
        coupon_discount: 0,
        shipping_cost: defaultRate?.amount ?? 0,
        grand_total: Math.max(0, cartData.subtotal - cartData.promo_discount + (defaultRate?.amount ?? 0)),
    });

    const form = useForm({
        address_id: defaultAddress ? defaultAddress.id : (null as number | null),
        label: 'Rumah',
        recipient_name: '',
        phone: '',
        province: '',
        city: '',
        district: '',
        postal_code: '',
        detail: '',
        save_address: true as boolean,
        shipping_rate_id: defaultRate ? defaultRate.id : 0,
        coupon_code: '',
        notes: '',
    });

    const refreshPreview = async (rateId: number, code: string | null) => {
        setPreviewing(true);
        try {
            const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;
            const res = await fetch('/checkout/preview', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    shipping_rate_id: rateId || null,
                    coupon_code: code || null,
                }),
            });

            if (!res.ok) {
                return;
            }

            const data = await res.json();
            setTotals({
                subtotal: data.subtotal,
                promo_discount: data.promo_discount,
                coupon_discount: data.coupon_discount,
                shipping_cost: data.shipping_cost,
                grand_total: data.grand_total,
            });

            if (code && code.trim() !== '') {
                if (data.coupon_error) {
                    setAppliedCoupon(null);
                    setCouponMessage(data.coupon_error);
                    form.setData('coupon_code', '');
                } else {
                    setAppliedCoupon(data.coupon_code);
                    setCouponMessage(`Kupon ${data.coupon_code} diterapkan.`);
                    form.setData('coupon_code', data.coupon_code ?? '');
                }
            } else {
                setAppliedCoupon(null);
                setCouponMessage(null);
                form.setData('coupon_code', '');
            }
        } finally {
            setPreviewing(false);
        }
    };

    useEffect(() => {
        if (form.data.shipping_rate_id) {
            void refreshPreview(form.data.shipping_rate_id, appliedCoupon);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.data.shipping_rate_id]);

    const handleApplyCoupon = () => {
        void refreshPreview(form.data.shipping_rate_id, couponInput.trim());
    };

    const handleRemoveCoupon = () => {
        setCouponInput('');
        void refreshPreview(form.data.shipping_rate_id, null);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            address_id: useNewAddress ? null : data.address_id,
            coupon_code: appliedCoupon ?? '',
        }));
        form.post('/checkout');
    };

    return (
        <StorefrontLayout>
            <Head title="Checkout | GodSpeed." />

            <div className="gs-container px-4 py-10 sm:px-8 lg:py-14">
                <div className="pb-5">
                    <MotionReveal yOffset={10}>
                        <p className="font-display text-[11px] tracking-[0.16em] text-[var(--gs-muted)] uppercase">
                            Checkout | DOKU {dokuEnv}
                        </p>
                    </MotionReveal>
                    <h1 className="mt-1 font-display text-2xl font-semibold tracking-[0.08em] uppercase sm:text-3xl">
                        <EditorialTextMask delay={0.05}>PENYELESAIAN PESANAN</EditorialTextMask>
                    </h1>
                </div>
                <HairlineDraw className="h-[1px] w-full bg-[var(--gs-border)]" />

                {!dokuConfigured && (
                    <MotionReveal
                        delay={0.08}
                        yOffset={10}
                        className="mt-6 border border-[#7A5413]/40 bg-[#FBF7EC] p-4 text-xs leading-relaxed text-[#5C4110]"
                    >
                        <div role="status">
                            <strong>Catatan Integrasi DOKU Sandbox:</strong> Kredensial DOKU Sandbox (`DOKU_CLIENT_ID` dan `DOKU_SECRET_KEY`) belum diisi pada server. Anda tetap dapat membuat pesanan dan melihat alur reservasi stok; sesi pembayaran DOKU akan aktif segera setelah kredensial sandbox dimasukkan ke file `.env`.
                        </div>
                    </MotionReveal>
                )}

                <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="space-y-8 lg:col-span-7">
                        <MotionReveal delay={0.06}>
                            <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                        1. Alamat Pengiriman
                                    </h2>
                                    {addresses.length > 0 && (
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.94 }}
                                            onClick={() => setUseNewAddress((v) => !v)}
                                            className="min-h-[40px] text-xs underline underline-offset-4"
                                        >
                                            {useNewAddress ? 'Pilih Alamat Tersimpan' : 'Gunakan Alamat Baru'}
                                        </motion.button>
                                    )}
                                </div>

                                <AnimatePresence mode="wait" initial={false}>
                                    {!useNewAddress && addresses.length > 0 ? (
                                        <motion.div
                                            key="saved-addresses"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.25, ease: GS_EASE }}
                                            className="mt-4 space-y-3"
                                        >
                                            {addresses.map((addr) => (
                                                <motion.label
                                                    key={addr.id}
                                                    whileHover={{ x: 2 }}
                                                    whileTap={{ scale: 0.99 }}
                                                    transition={GS_SPRING_TACTILE}
                                                    className={`flex cursor-pointer gap-3 border p-4 text-xs transition-colors ${
                                                        form.data.address_id === addr.id
                                                            ? 'border-[#191919] bg-[var(--gs-bg)]'
                                                            : 'border-[var(--gs-border)] hover:border-[#191919]'
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="saved_address"
                                                        checked={form.data.address_id === addr.id}
                                                        onChange={() => form.setData('address_id', addr.id)}
                                                        className="mt-0.5 h-4 w-4 accent-[#191919]"
                                                    />
                                                    <div className="space-y-1">
                                                        <p className="font-semibold text-[#191919]">
                                                            {addr.label} | {addr.recipient_name} ({addr.phone})
                                                        </p>
                                                        <p className="text-[var(--gs-muted)]">{addr.detail}</p>
                                                        <p className="text-[var(--gs-muted)]">
                                                            Kec. {addr.district}, {addr.city}, {addr.province} {addr.postal_code}
                                                        </p>
                                                    </div>
                                                </motion.label>
                                            ))}
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="new-address-form"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.25, ease: GS_EASE }}
                                            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
                                        >
                                            <div>
                                                <label htmlFor="chk-recipient" className="block text-xs font-medium uppercase">
                                                    Nama Penerima
                                                </label>
                                                <input
                                                    id="chk-recipient"
                                                    type="text"
                                                    required={useNewAddress}
                                                    value={form.data.recipient_name}
                                                    onChange={(e) => form.setData('recipient_name', e.target.value)}
                                                    placeholder="Nama lengkap penerima"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.recipient_name && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.recipient_name}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="chk-phone" className="block text-xs font-medium uppercase">
                                                    Nomor Telepon / WhatsApp
                                                </label>
                                                <input
                                                    id="chk-phone"
                                                    type="tel"
                                                    required={useNewAddress}
                                                    value={form.data.phone}
                                                    onChange={(e) => form.setData('phone', e.target.value)}
                                                    placeholder="08xxxxxxxxxx"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.phone && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.phone}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="chk-province" className="block text-xs font-medium uppercase">
                                                    Provinsi
                                                </label>
                                                <input
                                                    id="chk-province"
                                                    type="text"
                                                    required={useNewAddress}
                                                    value={form.data.province}
                                                    onChange={(e) => form.setData('province', e.target.value)}
                                                    placeholder="Contoh: DKI Jakarta"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.province && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.province}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="chk-city" className="block text-xs font-medium uppercase">
                                                    Kota / Kabupaten
                                                </label>
                                                <input
                                                    id="chk-city"
                                                    type="text"
                                                    required={useNewAddress}
                                                    value={form.data.city}
                                                    onChange={(e) => form.setData('city', e.target.value)}
                                                    placeholder="Contoh: Jakarta Selatan"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.city && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.city}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="chk-district" className="block text-xs font-medium uppercase">
                                                    Kecamatan
                                                </label>
                                                <input
                                                    id="chk-district"
                                                    type="text"
                                                    required={useNewAddress}
                                                    value={form.data.district}
                                                    onChange={(e) => form.setData('district', e.target.value)}
                                                    placeholder="Contoh: Mampang Prapatan"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.district && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.district}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="chk-postal" className="block text-xs font-medium uppercase">
                                                    Kode Pos
                                                </label>
                                                <input
                                                    id="chk-postal"
                                                    type="text"
                                                    required={useNewAddress}
                                                    value={form.data.postal_code}
                                                    onChange={(e) => form.setData('postal_code', e.target.value)}
                                                    placeholder="Contoh: 12730"
                                                    className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-sm"
                                                />
                                                {form.errors.postal_code && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.postal_code}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label htmlFor="chk-detail" className="block text-xs font-medium uppercase">
                                                    Alamat Lengkap
                                                </label>
                                                <textarea
                                                    id="chk-detail"
                                                    rows={3}
                                                    required={useNewAddress}
                                                    value={form.data.detail}
                                                    onChange={(e) => form.setData('detail', e.target.value)}
                                                    placeholder="Nama jalan, nomor rumah/gedung, patokan"
                                                    className="mt-1 w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] p-3 text-sm"
                                                />
                                                {form.errors.detail && (
                                                    <p role="alert" className="mt-1 text-xs text-[var(--gs-sale)]">
                                                        {form.errors.detail}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="flex min-h-[44px] items-center gap-2 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={form.data.save_address}
                                                        onChange={(e) => form.setData('save_address', e.target.checked)}
                                                        className="h-4 w-4 accent-[#191919]"
                                                    />
                                                    <span>Simpan alamat ini untuk pembelian berikutnya</span>
                                                </label>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </section>
                        </MotionReveal>

                        <MotionReveal delay={0.12}>
                            <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                                <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                    2. Metode Pengiriman (Tarif Zona Manual Admin)
                                </h2>
                                <p className="mt-1 text-xs text-[var(--gs-muted)]">
                                    Pilih layanan sesuai zona tujuan Anda. Tarif dihitung tetap oleh admin toko, bukan cek ongkir kurir real-time.
                                </p>

                                <div className="mt-4 space-y-5">
                                    {shippingZones.map((zone) => (
                                        <div key={zone.id}>
                                            <p className="text-xs font-semibold text-[#191919]">
                                                {zone.name}{' '}
                                                <span className="font-normal text-[var(--gs-muted)]">
                                                    ({zone.regions_json.join(', ')})
                                                </span>
                                            </p>
                                            <div className="mt-2 space-y-2">
                                                {zone.rates.map((rate) => {
                                                    const selected = form.data.shipping_rate_id === rate.id;
                                                    return (
                                                        <motion.label
                                                            key={rate.id}
                                                            whileHover={{ x: 2 }}
                                                            whileTap={{ scale: 0.99 }}
                                                            transition={GS_SPRING_TACTILE}
                                                            className={`flex cursor-pointer items-center justify-between gap-3 border p-3.5 text-xs transition-colors ${
                                                                selected
                                                                    ? 'border-[#191919] bg-[var(--gs-bg)]'
                                                                    : 'border-[var(--gs-border)] hover:border-[#191919]'
                                                            }`}
                                                        >
                                                            <span className="flex items-center gap-3">
                                                                <input
                                                                    type="radio"
                                                                    name="shipping_rate"
                                                                    checked={selected}
                                                                    onChange={() => form.setData('shipping_rate_id', rate.id)}
                                                                    className="h-4 w-4 accent-[#191919]"
                                                                />
                                                                <span>
                                                                    <strong className="block font-medium">{rate.name}</strong>
                                                                    <span className="text-[var(--gs-muted)]">
                                                                        Estimasi {rate.estimated_days_min}-{rate.estimated_days_max} hari kerja
                                                                    </span>
                                                                </span>
                                                            </span>
                                                            <span className="font-semibold tabular-nums">
                                                                {formatIDR(rate.amount)}
                                                            </span>
                                                        </motion.label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {form.errors.shipping_rate_id && (
                                    <p role="alert" className="mt-2 text-xs text-[var(--gs-sale)]">
                                        {form.errors.shipping_rate_id}
                                    </p>
                                )}
                            </section>
                        </MotionReveal>

                        <MotionReveal delay={0.18}>
                            <section className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6">
                                <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                    3. Kode Kupon &amp; Catatan Pesanan
                                </h2>

                                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                    <label htmlFor="chk-coupon" className="sr-only">
                                        Kode Kupon
                                    </label>
                                    <input
                                        id="chk-coupon"
                                        type="text"
                                        value={couponInput}
                                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                        placeholder="Masukkan kode kupon (mis. GSWELCOME10)"
                                        className="min-h-[44px] flex-1 border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs uppercase"
                                    />
                                    {appliedCoupon ? (
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.94 }}
                                            transition={GS_SPRING_TACTILE}
                                            onClick={handleRemoveCoupon}
                                            className="min-h-[44px] border border-[var(--gs-sale)] px-5 font-display text-xs tracking-[0.12em] text-[var(--gs-sale)] uppercase"
                                        >
                                            Hapus Kupon
                                        </motion.button>
                                    ) : (
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.94 }}
                                            transition={GS_SPRING_TACTILE}
                                            disabled={previewing || !couponInput.trim()}
                                            onClick={handleApplyCoupon}
                                            className="min-h-[44px] border border-[#191919] px-5 font-display text-xs tracking-[0.12em] uppercase transition-colors hover:bg-[#191919] hover:text-[#F7F6F0] disabled:opacity-50"
                                        >
                                            {previewing ? 'Memeriksa...' : 'Terapkan'}
                                        </motion.button>
                                    )}
                                </div>
                                <AnimatePresence>
                                    {couponMessage && (
                                        <motion.p
                                            key={couponMessage}
                                            role="status"
                                            initial={{ opacity: 0, y: -4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.22 }}
                                            className={`mt-2 text-xs ${appliedCoupon ? 'text-[var(--gs-success)]' : 'text-[var(--gs-sale)]'}`}
                                        >
                                            {couponMessage}
                                        </motion.p>
                                    )}
                                </AnimatePresence>
                                {form.errors.coupon_code && (
                                    <p role="alert" className="mt-2 text-xs text-[var(--gs-sale)]">
                                        {form.errors.coupon_code}
                                    </p>
                                )}

                                <div className="mt-4">
                                    <label htmlFor="chk-notes" className="block text-xs font-medium uppercase">
                                        Catatan untuk Pengiriman (Opsional)
                                    </label>
                                    <input
                                        id="chk-notes"
                                        type="text"
                                        value={form.data.notes}
                                        onChange={(e) => form.setData('notes', e.target.value)}
                                        placeholder="Instruksi tambahan bila diperlukan"
                                        className="mt-1 min-h-[44px] w-full border border-[var(--gs-border)] bg-[var(--gs-bg)] px-3 text-xs"
                                    />
                                </div>
                            </section>
                        </MotionReveal>
                    </div>

                    <aside className="lg:col-span-5">
                        <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-6 lg:sticky lg:top-24">
                            <h2 className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                                Ringkasan Pesanan ({cartData.item_count} item)
                            </h2>

                            <ul className="mt-4 divide-y divide-[var(--gs-hairline)]">
                                {cartData.items.map((item) => (
                                    <li key={item.id} className="flex gap-3 py-3 text-xs">
                                        <img
                                            src={item.image_url}
                                            alt={item.image_alt}
                                            width={56}
                                            height={70}
                                            onError={handleImageFallback}
                                            className="h-16 w-14 shrink-0 border border-[var(--gs-border)] object-cover"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium uppercase">{item.product_name}</p>
                                            <p className="text-[var(--gs-muted)]">
                                                {item.color} / {item.size} x {item.quantity}
                                            </p>
                                        </div>
                                        <span className="shrink-0 font-medium tabular-nums">
                                            {formatIDR(item.line_total)}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            <dl className="mt-4 space-y-2 border-t border-[var(--gs-border)] pt-4 text-xs">
                                <div className="flex justify-between">
                                    <dt className="text-[var(--gs-muted)]">Subtotal</dt>
                                    <dd className="tabular-nums">{formatIDR(totals.subtotal)}</dd>
                                </div>
                                {totals.promo_discount > 0 && (
                                    <div className="flex justify-between text-[var(--gs-sale)]">
                                        <dt>Diskon Promo / Flash Sale</dt>
                                        <dd className="tabular-nums">-{formatIDR(totals.promo_discount)}</dd>
                                    </div>
                                )}
                                <AnimatePresence>
                                    {totals.coupon_discount > 0 && (
                                        <motion.div
                                            key="coupon-discount-row"
                                            initial={{ opacity: 0, y: -4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            className="flex justify-between text-[var(--gs-success)]"
                                        >
                                            <dt>Diskon Kupon ({appliedCoupon})</dt>
                                            <dd className="tabular-nums">-{formatIDR(totals.coupon_discount)}</dd>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                <div className="flex justify-between">
                                    <dt className="text-[var(--gs-muted)]">Ongkos Kirim</dt>
                                    <motion.dd
                                        key={totals.shipping_cost}
                                        initial={{ opacity: 0.5, y: -2 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="tabular-nums"
                                    >
                                        {formatIDR(totals.shipping_cost)}
                                    </motion.dd>
                                </div>
                                <div className="flex justify-between border-t border-[#191919] pt-3 text-base font-semibold">
                                    <dt>Total Pembayaran</dt>
                                    <motion.dd
                                        key={totals.grand_total}
                                        initial={{ opacity: 0.5, scale: 0.96 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={GS_SPRING_TACTILE}
                                        className="tabular-nums"
                                    >
                                        {formatIDR(totals.grand_total)}
                                    </motion.dd>
                                </div>
                            </dl>

                            {(form.errors as Record<string, string>).cart && (
                                <p role="alert" className="mt-4 border border-[#9B332D] bg-[#FBF1F0] p-3 text-xs text-[#9B332D]">
                                    {(form.errors as Record<string, string>).cart}
                                </p>
                            )}

                            <MagneticWrap pull={5} className="mt-6 block w-full">
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="flex min-h-[50px] w-full items-center justify-center bg-[#191919] px-6 font-display text-xs font-semibold tracking-[0.16em] text-[#F7F6F0] uppercase transition-colors hover:bg-[#3A3935] disabled:opacity-60"
                                >
                                    {form.processing ? 'Membuat Pesanan...' : 'Buat Pesanan & Lanjut Bayar'}
                                </button>
                            </MagneticWrap>

                            <p className="mt-3 text-[11px] leading-relaxed text-[var(--gs-muted)]">
                                Total dihitung ulang oleh server Laravel sebelum reservasi stok dibuat. Pembayaran diarahkan ke halaman terenkripsi DOKU Checkout ({dokuEnv}).
                            </p>
                        </div>
                    </aside>
                </form>
            </div>
        </StorefrontLayout>
    );
}
