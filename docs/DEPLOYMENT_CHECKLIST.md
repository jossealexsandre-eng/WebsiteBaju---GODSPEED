# Checklist Deployment & Persiapan Go-Live GodSpeed.

Aplikasi saat ini berjalan dalam mode **Demo Portofolio / DOKU Sandbox**. Sebelum dioperasikan secara komersial untuk pelanggan nyata, seluruh item berikut wajib diselesaikan oleh pemilik merek dan tim deployment.

## 1. Infrastruktur & Keamanan Server

- [ ] Deploy di server PHP 8.2+ dengan Nginx/Apache mengarah ke direktori `public/`.
- [ ] Aktifkan sertifikat SSL/TLS (HTTPS penuh) untuk domain utama.
- [ ] Set `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, dan `APP_URL=https://domain-resmi-anda`.
- [ ] Jalankan `php artisan config:cache`, `php artisan route:cache`, `php artisan view:cache`, dan `npm run build`.
- [ ] Aktifkan Laravel Scheduler via cron (`* * * * * php /path/artisan schedule:run >> /dev/null 2>&1`) agar perintah `godspeed:reconcile-payments` berjalan otomatis setiap 5 menit.
- [ ] Siapkan backup rutin MySQL Server untuk database `godspeed`.

## 2. Aktivasi DOKU Checkout Production

- [ ] Selesaikan verifikasi KYC dan persetujuan merchant resmi DOKU.
- [ ] Pastikan kanal pembayaran yang diinginkan (VA, QRIS, E-Wallet, Kartu) aktif pada akun merchant production.
- [ ] Ganti `DOKU_ENV=production`, `DOKU_CLIENT_ID`, dan `DOKU_SECRET_KEY` dengan kredensial production di environment server (jangan simpan di repository git).
- [ ] Daftarkan `https://domain-resmi-anda/webhooks/doku` di DOKU Production Dashboard dan lakukan uji transaksi nominal kecil end-to-end.

## 3. Email Transaksional

- [ ] Ganti `MAIL_MAILER=log` dengan penyedia SMTP/API resmi (misalnya Postmark, SES, Resend, atau SMTP domain) untuk reset kata sandi dan notifikasi pesanan.

## 4. Katalog Nyata, Fotografi, & Kepatuhan Hukum

- [ ] Ganti seluruh 18 produk demo dan harga portofolio dengan inventaris fisik asli GodSpeed.
- [ ] Ganti seluruh foto demo sementara dari Unsplash dengan fotografi produk asli milik merek atau berlisensi komersial resmi.
- [ ] Ubah `GODSPEED_STORE_MODE=production` di `.env` agar label mode demo tidak tampil.
- [ ] Tinjau dan sahkan draf teks kebijakan di halaman `/about`, `/shipping`, `/returns`, `/contact`, `/privacy`, dan `/terms` bersama pemilik usaha / konsultan hukum (termasuk badan usaha, alamat resmi, kontak aktif, dan ketentuan pajak bila berlaku).
