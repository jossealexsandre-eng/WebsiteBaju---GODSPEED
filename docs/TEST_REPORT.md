# Laporan Pengujian & Acceptance Matrix GodSpeed.

**Tanggal Pengujian:** 19 November 2026  
**Database Uji:** MySQL 8.4.3 (`godspeed` untuk runtime, `godspeed_test` untuk PHPUnit)  
**Server Lokal Uji:** `http://127.0.0.1:8000` (Laravel 12.73.0 + Vite 6.1.1 production build)

---

## 1. Ringkasan Eksekusi Perintah Nyata

| Pengujian | Perintah | Hasil Aktual |
|---|---|---|
| TypeScript Type Check | `npx tsc --noEmit` | **PASS** (0 errors) |
| Production Frontend Build | `npm run build` | **PASS** (`app.css` 98.24 kB, semua halaman & aset Inertia terbangun bersih) |
| MySQL Migrations & Seed | `php artisan migrate --seed` | **PASS** (26 tabel + 18 produk demo + 108 varian + 34 gambar terverifikasi) |
| PHPUnit Automated Suite | `php artisan test` | **PASS** (31 passed, 142 assertions, durasi ~9.5s di MySQL `godspeed_test`) |
| Contrast Checker (WCAG AA) | `contrast-check.py` (9 pasangan warna) | **PASS** (seluruh pasangan teks 6.26:1 hingga 16.24:1) |
| Copy & Code Hygiene Scan | Scan em-dash & buzzwords (66 file) | **PASS** (0 em-dash, 0 AI buzzwords) |
| Headless Chrome 7-Breakpoint & Click-Through | `qa_verify.mjs` pada `127.0.0.1:8000` | **PASS** (28/28 cek lebar 320..1920px 0 overflow, 58/58 gambar termuat, 7/7 aksi UI lulus, 0 console/page error) |

---

## 2. Acceptance Matrix (21 Kriteria Master Prompt & PRD)

| # | Kriteria Penerimaan | Status | Bukti Pengujian |
|---|---|---|---|
| 1 | Landing page editorial & PDP tanpa login | **PASS** | `StorefrontAndCartTest`, visual screenshot desktop 1440px & mobile 390px, 0 console error |
| 2 | Katalog filter, search, sort & pagination | **PASS** | `StorefrontAndCartTest` + klik Search "Cargo" di Chrome -> `/search?q=Cargo` menampilkan `GS Utility Cargo Pants` |
| 3 | Pemilihan varian ukuran/warna & blokir stok habis | **PASS** | `StorefrontAndCartTest::test_sold_out_variant_cannot_be_added_to_cart` + klik PDP tanpa ukuran menampilkan error validasi |
| 4 | Keranjang guest add/qty/remove & persistensi | **PASS** | `StorefrontAndCartTest` + klik PDP `Tambah ke Tas` menaikkan counter `(1)` dan tampil di Cart Drawer |
| 5 | Guest klik Checkout diarahkan ke Register (bukan langsung bayar) | **PASS** | `StorefrontAndCartTest` + klik `Lanjut ke Checkout` di Chrome mendarat di `/register?intent=checkout` |
| 6 | Keranjang guest terjaga & merge setelah register/login | **PASS** | `StorefrontAndCartTest` memverifikasi merge dengan batas stok maksimum dan pengalihan kembali ke `/checkout` |
| 7 | Isolasi role Admin vs Customer & anti-IDOR order | **PASS** | `AdminSecurityAndReportingTest::test_customer_cannot_access_admin_or_another_users_order` (HTTP 403) |
| 8 | Admin CRUD produk, foto, varian, stok & refleksi di toko | **PASS** | `AdminSecurityAndReportingTest::test_admin_can_crud_product_adjust_stock_and_reports_count_paid_orders_only` |
| 9 | Total dihitung ulang di server Laravel (abaikan harga klien) | **PASS** | `CheckoutInventoryAndDokuTest` menguji input `grand_total=1` dari klien diabaikan dan dihitung ulang server |
| 10 | Flash sale window server & kupon invalid/expired ditolak | **PASS** | `PricingAndSignatureTest::test_server_pricing_enforces_promo_window_and_coupon_caps_without_double_stacking` |
| 11 | Konkurensi checkout stok terakhir anti-oversell | **PASS** | `CheckoutInventoryAndDokuTest::test_concurrent_last_item_checkouts_cannot_oversell` (MySQL `lockForUpdate`) |
| 12 | DOKU Sandbox live create payment & redirect nyata | **BLOCKED** | Membutuhkan kredensial `DOKU_CLIENT_ID` dan `DOKU_SECRET_KEY` dari DOKU Sandbox merchant milik klien (uji unit/feature memakai `MockPaymentGateway` terpisah untuk lingkungan `testing` saja) |
| 13 | Signature webhook salah ditolak & duplikat SUCCESS idempoten | **PASS** | `CheckoutInventoryAndDokuTest` (signature salah -> HTTP 401; duplikat SUCCESS -> HTTP 200 tanpa pemotongan stok ganda) |
| 14 | Return URL browser saja tidak pernah menandai order paid | **PASS** | `CheckoutInventoryAndDokuTest` (`GET /payment/return?status=SUCCESS` mempertahankan `pending_payment`) |
| 15 | Notifikasi `FAILED` DOKU Checkout tidak langsung menutup order | **PASS** | `CheckoutInventoryAndDokuTest` (`FAILED` mempertahankan `pending_payment` dan reservasi stok) |
| 16 | Kedaluwarsa melepas reservasi sekali; late success -> `needs_review` | **PASS** | `CheckoutInventoryAndDokuTest::test_expiry_releases_reservation_once_and_late_success_flags_needs_review` |
| 17 | Snapshot item pesanan tetap imutabel setelah produk diedit | **PASS** | `CheckoutInventoryAndDokuTest` memverifikasi nama & harga snapshot tetap utuh pasca-edit produk |
| 18 | Laporan omzet admin hanya menghitung pesanan terbayar | **PASS** | `AdminSecurityAndReportingTest` memverifikasi order `paid` 500k dihitung dan order `pending_payment` 900k dikecualikan |
| 19 | Responsivitas 320, 375, 390, 768, 1024, 1440, 1920px (0 overflow) | **PASS** | `qa_verify.mjs` 28/28 cek (`scrollWidth <= innerWidth`) pada `/`, `/shop`, `/products/...`, `/register?intent=checkout` |
| 20 | Unit test matematika Rupiah integer, promo cap, & HMAC DOKU | **PASS** | `PricingAndSignatureTest` lulus penuh |
| 21 | Build frontend (`npm run build`), migrasi, seeder, & PHPUnit | **PASS** | Seluruh perintah keluar dengan exit code 0 |

---

## 3. Catatan Item Terblokir (Honest Blockers)

1. **`REFERENCE_GODSPEED.png` tidak ditemukan** di root workspace maupun `C:\Users\ASUS\Downloads`. Komposisi visual dibangun mengikuti spesifikasi rinci pada `GODSPEED_PRD.md` Bagian 5 dan `GODSPEED_SUPER_MASTER_PROMPT.md` Bagian 03.
2. **DOKU Sandbox Live End-to-End API & Webhook Delivery:** Belum dapat diuji ke server `api-sandbox.doku.com` karena `.env` belum berisi `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, dan HTTPS tunnel publik untuk `DOKU_NOTIFICATION_URL`. Seluruh logika kriptografi Non-SNAP, validasi webhook, idempotensi, dan transisi inventaris sudah teruji penuh secara otomatis di PHPUnit.
3. **Pengiriman Email SMTP Nyata:** Saat ini menggunakan `MAIL_MAILER=log` untuk pengembangan lokal sesuai spesifikasi PRD.
