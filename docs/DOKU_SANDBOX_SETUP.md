# Panduan Integrasi DOKU Checkout Sandbox (Non-SNAP)

GodSpeed. mengintegrasikan **DOKU Hosted Checkout (Non-SNAP)** melalui layanan backend `App\Services\Payment\DokuCheckoutService` dan utilitas kriptografi `App\Services\Payment\DokuSignature`.

## 1. Variabel Environment yang Dibutuhkan

Isi variabel berikut di file `.env` server (jangan pernah menaruh `DOKU_SECRET_KEY` di git atau kode frontend React):

```env
DOKU_ENV=sandbox
DOKU_CLIENT_ID=MCH-XXXX-XXXXXXXXXXXX
DOKU_SECRET_KEY=SK-XXXXXXXXXXXXXXXXXXXX
DOKU_NOTIFICATION_URL=https://domain-atau-tunnel-anda.example/webhooks/doku
DOKU_PAYMENT_DUE_MINUTES=60
DOKU_REPLAY_WINDOW_SECONDS=900
```

- **Sandbox Endpoint Checkout:** `POST https://api-sandbox.doku.com/checkout/v1/payment`
- **Sandbox Check Status API:** `GET https://api-sandbox.doku.com/orders/v1/status/{invoice_number}`
- **Production Endpoint:** hanya aktif jika `DOKU_ENV=production` dan merchant telah lolos KYC serta aktivasi channel pembayaran resmi DOKU.

## 2. Pengaturan di DOKU Sandbox Back Office

1. Daftar atau masuk ke DOKU Sandbox Back Office.
2. Salin **Client ID** dan **Secret Key** dari menu konfigurasi API Non-SNAP, lalu simpan ke `.env`.
3. Karena DOKU **tidak dapat mengirim webhook ke `127.0.0.1` atau `localhost`**, gunakan HTTPS tunnel publik yang tepercaya (misalnya Cloudflare Tunnel atau ngrok) saat menguji webhook di komputer lokal.
4. Daftarkan **Notification URL** di DOKU Sandbox Dashboard ke:
   `https://<domain-tunnel-anda>/webhooks/doku`

## 3. Alur Keamanan & Trust Boundary

1. **Pembuatan Pesanan:** Server mengunci varian di MySQL (`SELECT ... FOR UPDATE`), mereservasi stok, lalu menyimpan order berstatus `pending_payment`.
2. **Inisiasi Pembayaran:** Setelah transaksi database commit, backend memanggil DOKU Checkout dengan header bertanda tangan (`Client-Id`, `Request-Id`, `Request-Timestamp` UTC, `Digest` SHA-256 Base64, dan `Signature` HMAC-SHA256 Base64).
3. **Browser Return URL (`/payment/return`):** Tidak pernah dipercaya sebagai bukti lunas. Halaman ini hanya membaca status aktual dari database.
4. **Verifikasi Webhook (`POST /webhooks/doku`):**
   - Route ini bebas CSRF cookie khusus di `bootstrap/app.php` karena diautentikasi secara kriptografis melalui signature.
   - Server menghitung ulang `Digest` dari **raw request body yang tidak dimodifikasi**, memeriksa `Client-Id`, jendela waktu replay, kecocokan `invoice_number`, nominal integer IDR, dan mata uang `IDR`.
   - Event dicatat di tabel `payment_events` dengan `provider_event_key` unik sehingga webhook duplikat bersifat idempoten dan tidak memotong stok dua kali.
5. **Aturan Khusus Status `FAILED` pada DOKU Checkout:** Sesuai dokumentasi DOKU Checkout, notifikasi `FAILED` pada satu kanal tidak langsung membatalkan pesanan karena pembeli masih dapat mengganti metode pembayaran sebelum `payment_expires_at`.
6. **Rekonsiliasi & Pembayaran Terlambat:**
   Jalankan `php artisan godspeed:reconcile-payments` (sudah terdaftar di `routes/console.php` setiap 5 menit). Pesanan yang melewati batas waktu akan melepaskan reservasi stok satu kali. Jika notifikasi `SUCCESS` datang terlambat setelah stok dilepas, pesanan otomatis ditandai `needs_review` agar ditangani admin tanpa oversell.

## 4. Simulasi Pengujian Manual Sandbox

1. Tambahkan produk ke tas belanja, klik Checkout, daftar/masuk akun customer.
2. Pilih alamat dan tarif ongkir manual, lalu klik **Buat Pesanan & Lanjut Bayar**.
3. Klik **Bayar Sekarang via DOKU Checkout** untuk diarahkan ke halaman DOKU Sandbox.
4. Selesaikan simulasi pembayaran (misalnya Virtual Account / QRIS Sandbox) di DOKU Simulator.
5. Pantau `storage/logs/laravel.log` dan menu **Admin > Pesanan** untuk memastikan webhook masuk dengan signature valid, status berubah menjadi `Pembayaran diterima`, dan stok fisik berkurang satu kali.
