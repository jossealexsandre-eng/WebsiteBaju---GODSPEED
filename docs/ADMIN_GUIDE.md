# Panduan Operasional Admin CMS GodSpeed.

Panel admin dapat diakses di `/admin` hanya oleh akun dengan peran `admin`. Pelanggan biasa yang mencoba mengakses `/admin` akan menerima respon HTTP `403 Forbidden`.

## 1. Membuat Akun Admin Pertama

Jalankan perintah berikut dari root project:

```powershell
php artisan godspeed:create-admin
```

Masukkan nama, email, dan kata sandi (minimal 10 karakter). Setelah selesai, masuk melalui `/login` dan Anda akan diarahkan otomatis ke `/admin`.

## 2. Mengelola Produk, Foto, Ukuran, Warna, dan Stok

1. Buka menu **Katalog > Produk & Stok**, lalu klik **+ Tambah Produk**.
2. Isi nama produk, kategori, harga dasar dalam integer Rupiah (contoh: `449000`), deskripsi, material, panduan perawatan, dan panduan ukuran.
3. Pilih status `active` agar langsung tampil di toko publik, atau `draft` untuk menyimpannya sementara.
4. Tambahkan varian awal (SKU unik, ukuran, warna, stok fisik) serta unggah foto (JPG/PNG/WebP maksimal 4 MB) atau tempel URL foto.
5. Setelah produk tersimpan, buka halaman Edit produk untuk:
   - Menambah lebih banyak kombinasi **Ukuran x Warna** pada tabel Varian.
   - Melakukan **Penyesuaian Stok Fisik** dengan menyertakan **Alasan Audit** (tercatat otomatis di tabel `inventory_movements` dan `audit_logs`). Sistem mencegah penurunan stok fisik di bawah jumlah yang sedang direservasi oleh pesanan aktif.
   - Mengunggah beberapa foto galeri dan memilih foto utama (**Jadikan Utama**).

## 3. Mengelola Promo, Flash Sale, dan Kupon

- **Flash Sale & Promo (`/admin/promotions`):** Tentukan nama promo, jenis (`flash` menampilkan blok countdown di homepage, `sale` untuk potongan reguler), nilai diskon persen atau nominal tetap, waktu mulai dan berakhir (waktu server `Asia/Jakarta`), serta daftar produk yang termasuk promo.
- **Kupon Diskon (`/admin/coupons`):** Atur kode unik (contoh `GSWELCOME10`), minimum belanja, batas diskon maksimum, kuota total, serta batas pakai per pelanggan. Kupon berlaku hanya untuk item harga normal agar tidak terjadi penumpukan diskon ganda dengan flash sale.

## 4. Mengelola Pesanan & Pengiriman

1. Buka **Operasional > Pesanan** untuk mencari berdasarkan nomor order (`GS-...`), nomor invoice DOKU, atau nama/email pelanggan.
2. Pesanan yang masih `Menunggu pembayaran` tidak dapat ditandai lunas secara manual tanpa verifikasi DOKU. Gunakan tombol **Cek Status DOKU API** bila diperlukan rekonsiliasi manual.
3. Setelah status menjadi **Pembayaran diterima**, admin dapat mengubah tahapan fulfillment (`Sedang diproses` -> `Dikirim` -> `Selesai`) serta mengisi **Nomor Resi Pengiriman** secara manual.
4. Untuk mengubah tarif pengiriman per wilayah, buka **Promosi & Toko > Ongkir Manual**.

## 5. Mengelola Banner Homepage & Laporan Penjualan

- **Banner & Konten (`/admin/content`):** Ubah teks announcement bar, judul/CTA/gambar Hero utama, dan editorial Lookbook secara langsung dari CMS.
- **Laporan (`/admin/reports`):** Pilih rentang tanggal untuk melihat omzet terkonfirmasi (**hanya menghitung pesanan lunas**), jumlah order lunas, produk terlaris, dan daftar varian stok rendah.
