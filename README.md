# GodSpeed. | Premium Editorial Fashion E-Commerce

Aplikasi e-commerce fashion bergaya editorial minimalis untuk label **GodSpeed.**, dibangun sebagai single full-stack monolith dengan **Laravel 12 + Inertia.js + React + TypeScript + Tailwind CSS v4**, database **MySQL Server** (`godspeed`), serta integrasi pembayaran **DOKU Checkout (Non-SNAP, Sandbox default)**.

> **Status Data Awal:** Katalog 18 produk, harga dalam Rupiah (IDR), tarif ongkir manual, dan fotografi Unsplash yang ter-seed merupakan **data demo portofolio**, bukan inventaris barang nyata untuk transaksi komersial.

## Arsitektur & Stack

- **Frontend:** React 19, TypeScript 5.7, Inertia.js v2, Tailwind CSS v4, Vite 6
- **Backend:** Laravel 12 (PHP 8.3), Eloquent ORM, Session Authentication, Policies & Role Middleware
- **Database:** MySQL 8+ (`godspeed`, InnoDB, `utf8mb4_unicode_ci`) dikelola melalui MySQL Workbench
- **Payment Gateway:** DOKU Hosted Checkout Non-SNAP (`/checkout/v1/payment`, webhook `/webhooks/doku`, Check Status `/orders/v1/status/{invoice}`)

## Fitur Utama

1. **Storefront Editorial:** Announcement bar dinamis, hero fotografi berstruktur, grid 4 kolom `READY-TO-WEAR`, daftar `CATEGORIES` dengan garis horizontal tipis, `THE EDIT / LOOKBOOK`, `NEW ARRIVALS`, dan `ARCHIVE FLASH SALE` berbasis waktu server.
2. **Katalog & PDP:** Pencarian, filter kategori/koleksi/ukuran/warna/rentang harga/ketersediaan, sorting, galeri multi-foto dengan fallback lokal, pemilihan warna dan ukuran per SKU dengan stok real-time, panduan ukuran, material, dan wishlist.
3. **Keranjang Guest ke Registrasi Checkout:** Pengunjung dapat menambah, mengubah jumlah, dan menghapus barang tanpa akun. Saat menekan **Checkout**, guest diarahkan ke halaman **Daftar Akun** (`/register?intent=checkout`) dengan tautan masuk bagi pemilik akun lama. Isi keranjang digabungkan otomatis ke akun setelah autentikasi dengan validasi stok maksimum.
4. **Checkout & Inventaris Transaksional:** Tarif pengiriman manual per zona (dikelola admin), perhitungan ulang seluruh harga/promo/kupon/ongkir secara server-side, penguncian baris varian MySQL (`SELECT ... FOR UPDATE`), reservasi stok bertenggat waktu, serta snapshot permanen untuk item dan alamat pesanan.
5. **DOKU Checkout Sandbox & Webhook:** Signature HMAC-SHA256 Non-SNAP, verifikasi raw request body + digest + anti-replay, deduplikasi event idempoten (`payment_events`), penanganan status `FAILED` sementara tanpa menutup pesanan, serta komando rekonsiliasi `php artisan godspeed:reconcile-payments`.
6. **Panel Admin CMS (`/admin`):** Dashboard omzet terkonfirmasi (hanya pesanan lunas), CRUD produk/varian/foto/stok dengan audit log, kategori, koleksi, promosi/flash sale, kupon, ongkir manual, pesanan & resi, pelanggan (tanpa akses kata sandi), editor banner/konten, dan laporan penjualan.

## Panduan Setup Lokal (Windows + Laragon / MySQL Workbench)

### Prasyarat

- PHP 8.2+ (dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `curl`, `gd`, `fileinfo`, `zip`, `bcmath`)
- Composer 2.x
- Node.js 20+ & npm
- MySQL Server 8+ (misalnya melalui Laragon atau MySQL Installer) dan MySQL Workbench sebagai GUI

### 1. Siapkan Database MySQL

Buka **MySQL Workbench**, hubungkan ke MySQL Server lokal Anda, lalu jalankan SQL berikut:

```sql
CREATE DATABASE IF NOT EXISTS godspeed CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS godspeed_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Konfigurasi Environment

Salin `.env.example` menjadi `.env` (jika belum ada) dan isi kredensial MySQL lokal Anda:

```env
APP_NAME="GodSpeed."
APP_URL=http://127.0.0.1:8000
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=godspeed
DB_USERNAME=root
DB_PASSWORD=
DOKU_ENV=sandbox
DOKU_CLIENT_ID=<FROM_DOKU_DASHBOARD>
DOKU_SECRET_KEY=<FROM_DOKU_DASHBOARD>
DOKU_NOTIFICATION_URL=<PUBLIC_HTTPS_URL_WHEN_READY>
```

### 3. Instalasi Dependensi, Migrasi & Seed Demo

```powershell
composer install
npm install
php artisan key:generate
php artisan storage:link
php artisan migrate --seed
npm run build
```

### 4. Buat Akun Admin Pertama (Aman via CLI)

Registrasi publik hanya membuat peran `customer`. Buat akun admin pertama secara interaktif tanpa menaruh password di source code:

```powershell
php artisan godspeed:create-admin
```

### 5. Menjalankan Aplikasi Lokal

Jalankan server Laravel (atau gunakan `composer run dev` untuk menjalankan PHP + Vite + Queue sekaligus):

```powershell
php artisan serve
# atau untuk mode development hot-reload:
composer run dev
```

Buka `http://127.0.0.1:8000` di browser.

### 6. Menjalankan Pengujian Otomatis

```powershell
php artisan test
```

## Dokumentasi Lanjutan

- [Panduan DOKU Checkout Sandbox](docs/DOKU_SANDBOX_SETUP.md)
- [Panduan Penggunaan Admin CMS](docs/ADMIN_GUIDE.md)
- [Laporan Pengujian & Acceptance Matrix](docs/TEST_REPORT.md)
- [Checklist Persiapan Deployment & Go-Live](docs/DEPLOYMENT_CHECKLIST.md)
