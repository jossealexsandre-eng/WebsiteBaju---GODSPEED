import { ProductCard } from '@/components/shop/ProductCard';
import { AccountLayout } from '@/layouts/AccountLayout';
import { ProductCardData } from '@/types/godspeed';
import { Head, Link } from '@inertiajs/react';

interface WishlistPageProps {
    products: ProductCardData[];
}

export default function AccountWishlistPage({ products }: WishlistPageProps) {
    return (
        <AccountLayout title="Wishlist Tersimpan">
            <Head title="Wishlist | GodSpeed." />

            {products.length === 0 ? (
                <div className="border border-[var(--gs-border)] bg-[var(--gs-surface)] p-12 text-center">
                    <p className="font-display text-sm font-medium tracking-[0.08em] uppercase">Daftar simpan masih kosong</p>
                    <p className="mt-2 text-xs text-[var(--gs-muted)]">
                        Tekan ikon hati pada produk yang Anda sukai untuk menyimpannya di sini.
                    </p>
                    <Link
                        href="/shop"
                        className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#191919] px-6 font-display text-xs tracking-[0.14em] text-[#F7F6F0] uppercase"
                    >
                        Jelajahi Katalog
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}
        </AccountLayout>
    );
}
