# Davinstore, website top up game

Jalanin di laptop: `npm install`, lalu `npm run dev`. Toko di alamat yang muncul, admin di `/admin`. Password admin ada di file `.env`, yang dibuat otomatis waktu pertama kali jalan.

Selama akun Tripay dan Digiflazz belum diisi, toko jalan dalam mode demo: pembayaran disimulasikan dan nggak ada barang yang dikirim. User ID yang diawali `0000` sengaja digagalkan buat nyoba alur kendala.

## Buat jualan beneran

1. Daftar Digiflazz (supplier) dan Tripay (pembayaran). Apigames opsional, buat cek nickname.
2. Sewa VPS dengan IP tetap. Digiflazz cuma nerima permintaan dari IP yang didaftarkan, dan IP server Vercel berubah-ubah.
3. Di VPS: `npm install`, `npm run build`, isi `.env`, lalu `npm start`. Pasang nginx atau Caddy buat HTTPS dan isi `TRUST_PROXY=1`.
4. Uji coba dulu: isi kunci mode uji coba, biarkan `TRIPAY_SANDBOX=1` dan `DIGIFLAZZ_TEST=1`.
5. Di dashboard Digiflazz, isi webhook `https://alamat-toko/api/hook/digiflazz` dan secret yang sama dengan `DIGIFLAZZ_WEBHOOK_SECRET`. Alamat webhook Tripay dikirim otomatis: `/api/hook/tripay`.
6. Di admin: Ringkasan > Ambil harga supplier, isi kode supplier tiap nominal di Harga, lalu cek Format tujuan di Setelan.
7. Ganti ke kunci asli dan kosongkan `TRIPAY_SANDBOX` serta `DIGIFLAZZ_TEST` bersamaan. Kalau cuma salah satu yang asli, toko menutup diri.
8. Coba beli satu nominal termurah pakai uang sendiri sebelum dibuka.

Cadangkan folder `data/` secara rutin waktu server mati, atau pakai Postgres lewat `DATABASE_URL`.

## Isi folder

- `server/app.js`: harga, pesanan, pembayaran, pengiriman, admin. `server/providers.js`: Tripay, Digiflazz, Apigames. `server/db.js`: tabel dan isi awal.
- `src/`: tampilan toko dan admin. `src/data.js`: daftar game, artikel, dan halaman kebijakan.
- `test/`: `npm test`. `art/banner.py`: banner 3D, dirender pakai Blender.
- `api/index.js` dan `vercel.json`: buat Vercel, wajib pakai `DATABASE_URL`.
