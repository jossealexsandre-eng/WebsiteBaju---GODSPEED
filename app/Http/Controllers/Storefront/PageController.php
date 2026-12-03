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
                        'heading' => 'Komitmen Kualitas',
                        'body' => 'Diproduksi dalam jumlah terukur di studio kami di Jakarta Selatan, setiap pakaian melewati tahap pemilihan kain katun berat, pengujian jahitan, serta kurasi potongan yang tahan lama.',
                    ],
                ],
            ],
            'shipping' => [
                'slug' => 'shipping',
                'eyebrow' => 'PENGIRIMAN',
                'title' => 'PENGIRIMAN & TARIF ZONA',
                'lead' => 'GodSpeed. melayani pengiriman ke seluruh Indonesia dengan tarif transparan berdasarkan wilayah tujuan.',
                'sections' => [
                    [
                        'heading' => 'Waktu Pemrosesan',
                        'body' => 'Pesanan dengan status pembayaran terverifikasi diproses pada hari kerja berikutnya (Senin sampai Jumat). Nomor resi pengiriman akan tampil di halaman detail pesanan akun Anda segera setelah paket diserahkan ke kurir.',
                    ],
                ],
            ],
            'returns' => [
                'slug' => 'returns',
                'eyebrow' => 'PENUKARAN & PENGEMBALIAN',
                'title' => 'KEBIJAKAN RETUR',
                'lead' => 'Kami berkomitmen memastikan setiap potongan pas dan sesuai standar kualitas GodSpeed.',
                'sections' => [
                    [
                        'heading' => 'Ketentuan Penukaran & Pengembalian',
                        'body' => 'Pengajuan penukaran ukuran atau klaim cacat produksi berlaku maksimal 7 hari setelah paket diterima, dengan label kain masih terpasang dan produk belum dicuci atau dipakai. Hubungi layanan pelanggan kami dengan menyertakan nomor pesanan untuk diproses.',
                    ],
                ],
            ],
            'contact' => [
                'slug' => 'contact',
                'eyebrow' => 'HUBUNGI KAMI',
                'title' => 'KONTAK STUDIO',
                'lead' => 'Untuk pertanyaan pesanan, panduan ukuran, atau informasi kerja sama, hubungi layanan pelanggan kami melalui detail berikut.',
                'sections' => [
                    [
                        'heading' => 'Studio & Layanan Pelanggan',
                        'body' => 'Distrik Kemang, Jakarta Selatan. Jam operasional studio: Senin sampai Jumat, 10.00 sampai 18.00 WIB. Seluruh pertanyaan terkait pesanan dapat disampaikan melalui halaman akun atau saluran resmi GodSpeed.',
                    ],
                ],
            ],
            'privacy' => [
                'slug' => 'privacy',
                'eyebrow' => 'PRIVASI',
                'title' => 'KEBIJAKAN PRIVASI',
                'lead' => 'GodSpeed. menghormati privasi Anda dan melindungi setiap data pribadi yang dibagikan saat berbelanja di toko kami.',
                'sections' => [
                    [
                        'heading' => 'Data yang Disimpan',
                        'body' => 'Kami menyimpan nama, alamat email, alamat pengiriman, serta riwayat pesanan untuk memproses dan mengirimkan transaksi Anda. GodSpeed. tidak pernah menyimpan nomor kartu pembayaran atau kredensial perbankan Anda.',
                    ],
                    [
                        'heading' => 'Hak Pengguna',
                        'body' => 'Pelanggan dapat memperbarui data profil dan alamat kapan saja melalui halaman Akun. Permintaan penghapusan akun dapat diajukan melalui layanan pelanggan kami.',
                    ],
                ],
            ],
            'terms' => [
                'slug' => 'terms',
                'eyebrow' => 'KETENTUAN LAYANAN',
                'title' => 'SYARAT & KETENTUAN',
                'lead' => 'Dengan mengakses dan bertransaksi di situs GodSpeed., Anda menyetujui ketentuan layanan yang berlaku di bawah ini.',
                'sections' => [
                    [
                        'heading' => 'Harga, Stok & Pembayaran',
                        'body' => 'Seluruh harga ditampilkan dalam Rupiah (IDR). Ketersediaan stok diverifikasi otomatis saat pembuatan pesanan. Pesanan yang belum dibayar melewati batas waktu akan dibatalkan otomatis dan stok dilepaskan kembali.',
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
