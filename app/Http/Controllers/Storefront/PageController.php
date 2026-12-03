<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\ShippingZone;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function show(string $page): Response
    {
        $pages = [
            'about' => [
                'slug' => 'about',
                'eyebrow' => 'TENTANG LABEL',
                'title' => 'GODSPEED.',
                'lead' => 'GodSpeed. adalah label busana ready-to-wear independen yang berfokus pada siluet harian berstruktur, gramasi kain padat, dan palet netral hangat.',
                'sections' => [
                    [
                        'heading' => 'Pendekatan Desain',
                        'body' => 'Setiap potongan dikembangkan dari kebutuhan berpakaian sehari-hari: mudah dipadukan lintas musim, nyaman untuk iklim tropis perkotaan, dan bebas dari ornamen dekoratif yang tidak perlu.',
                    ],
                    [
                        'heading' => 'Catatan Lingkungan Demo',
                        'body' => 'Katalog produk, harga dalam Rupiah, dan foto editorial pada aplikasi ini merupakan data demo portofolio. Sebelum peluncuran komersial nyata, pemilik merek akan mengganti katalog dengan stok fisik dan fotografi milik sendiri.',
                    ],
                ],
            ],
            'shipping' => [
                'slug' => 'shipping',
                'eyebrow' => 'PENGIRIMAN',
                'title' => 'PENGIRIMAN & TARIF ZONA',
                'lead' => 'Pengiriman pada fase saat ini menggunakan tarif tetap manual berdasarkan zona tujuan yang dikelola oleh tim toko. Integrasi cek ongkir kurir otomatis akan ditambahkan pada fase lanjutan.',
                'sections' => [
                    [
                        'heading' => 'Waktu Pemrosesan (Draf Kebijakan Merchant)',
                        'body' => 'Pesanan dengan status pembayaran terverifikasi diproses pada hari kerja berikutnya. Nomor resi diperbarui secara manual oleh tim operasional di halaman detail pesanan Anda. Kebijakan operasional final memerlukan persetujuan pemilik usaha sebelum peluncuran publik.',
                    ],
                ],
            ],
            'returns' => [
                'slug' => 'returns',
                'eyebrow' => 'PENUKARAN & PENGEMBALIAN',
                'title' => 'KEBIJAKAN RETUR (DRAF)',
                'lead' => 'Halaman ini berisi draf kebijakan penukaran ukuran dan pengembalian barang yang perlu ditinjau serta disetujui secara hukum oleh pemilik usaha sebelum penjualan riil.',
                'sections' => [
                    [
                        'heading' => 'Ketentuan Umum Draf',
                        'body' => 'Pengajuan penukaran ukuran atau klaim cacat produksi berlaku maksimal 7 hari setelah paket diterima, dengan label kain masih terpasang dan produk belum dicuci. Pemrosesan pengembalian dana dilakukan melalui prosedur layanan pelanggan tertulis.',
                    ],
                ],
            ],
            'contact' => [
                'slug' => 'contact',
                'eyebrow' => 'HUBUNGI KAMI',
                'title' => 'KONTAK STUDIO',
                'lead' => 'Untuk pertanyaan pesanan, panduan ukuran, atau informasi kerja sama, hubungi layanan pelanggan melalui detail berikut.',
                'sections' => [
                    [
                        'heading' => 'Alamat & Saluran Kontak (Placeholder Pra-Rilis)',
                        'body' => 'Distrik Kemang, Jakarta Selatan. Email layanan: hello@godspeed.example. Jam operasional studio: Senin sampai Jumat, 10.00 sampai 18.00 WIB. Ganti dengan alamat dan kanal bisnis resmi sebelum publikasi komersial.',
                    ],
                ],
            ],
            'privacy' => [
                'slug' => 'privacy',
                'eyebrow' => 'PRIVASI',
                'title' => 'KEBIJAKAN PRIVASI (DRAF)',
                'lead' => 'Draf kebijakan privasi ini menjelaskan pengelolaan data akun, alamat pengiriman, dan riwayat transaksi pelanggan GodSpeed. Wajib ditinjau oleh pemilik usaha dan konsultan hukum sebelum go-live.',
                'sections' => [
                    [
                        'heading' => 'Data yang Disimpan',
                        'body' => 'Kami menyimpan nama, alamat email, kata sandi terenkripsi hash, alamat pengiriman, serta riwayat pesanan untuk memproses transaksi Anda. GodSpeed. tidak pernah menyimpan nomor kartu pembayaran atau kredensial perbankan; pemrosesan pembayaran dilakukan di halaman terenkripsi DOKU Checkout.',
                    ],
                    [
                        'heading' => 'Hak Pengguna',
                        'body' => 'Pelanggan dapat memperbarui data profil dan alamat melalui halaman Akun. Permintaan penghapusan akun dapat diajukan melalui kontak layanan pelanggan resmi.',
                    ],
                ],
            ],
            'terms' => [
                'slug' => 'terms',
                'eyebrow' => 'KETENTUAN LAYANAN',
                'title' => 'SYARAT & KETENTUAN (DRAF)',
                'lead' => 'Draf ketentuan penggunaan layanan toko online GodSpeed. Harap lengkapi badan hukum, ketentuan pajak, dan ketentuan promo resmi sebelum beroperasi secara komersial.',
                'sections' => [
                    [
                        'heading' => 'Harga, Stok & Pembayaran',
                        'body' => 'Seluruh harga ditampilkan dalam Rupiah (IDR). Ketersediaan stok diverifikasi ulang pada server saat pembuatan pesanan. Pesanan yang tidak dibayar hingga batas waktu kedaluwarsa akan dibatalkan otomatis dan stok dilepaskan kembali.',
                    ],
                ],
            ],
        ];

        abort_unless(isset($pages[$page]), 404);

        $shippingZones = $page === 'shipping'
            ? ShippingZone::query()->where('is_active', true)->with(['rates' => fn ($q) => $q->where('is_active', true)])->get()
            : [];

        return Inertia::render('info/page', [
            'page' => $pages[$page],
            'shippingZones' => $shippingZones,
        ]);
    }
}
