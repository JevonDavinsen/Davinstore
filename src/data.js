// Nama store, daftar game, artikel, dan tanya jawab. Harga, promo, dan biaya di sini cuma isi awal; setelah toko jalan, semuanya diatur dari /admin.
export const BRAND = { name: 'Davinstore', tagline: 'Top up game' }

const P = (n, price, extra = {}) => ({ id: String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-'), qty: typeof n === 'number' ? n : 0, name: n, price, ...extra })
const UID = [{ key: 'uid', label: 'User ID', ph: '123456789', re: /^\d{5,12}$/, err: 'User ID cuma angka, 5 sampai 12 digit.' }]
const server = (opts) => ({ key: 'server', label: 'Server', options: opts })
const HOYO = ['Asia', 'America', 'Europe', 'TW, HK, MO']

export const GAMES = [
  { slug: 'mobile-legends', name: 'Mobile Legends', maker: 'Moonton', unit: 'Diamond', tone: '#34466a', cat: 'game', hot: true, combo: true,
    fields: [UID[0], { key: 'zone', label: 'Server', ph: '1234', re: /^\d{4,5}$/, err: 'Server cuma angka, 4 atau 5 digit.' }],
    help: 'Buka game, ketuk foto profil di kiri atas. User ID ada di bawah nama kamu, dan angka dalam kurung itu Server.',
    passes: [P('Weekly Diamond Pass', 30300), P('Twilight Pass', 157200), P('Weekly Elite Pack', 15900), P('Monthly Epic Pack', 82900)],
    items: [P(5, 1700), P(12, 3900), P(19, 6100), P(28, 8900), P(44, 13300), P(59, 17800), P(85, 25500), P(170, 50900), P(240, 72000), P(296, 88600), P(408, 121800), P(568, 166200), P(875, 254900), P(2010, 554000), P(4830, 1330000)] },
  { slug: 'free-fire', name: 'Free Fire', maker: 'Garena', unit: 'Diamond', tone: '#5c3a26', cat: 'game', hot: true, combo: true,
    fields: [{ ...UID[0], label: 'Player ID' }], help: 'Buka game, ketuk foto profil di kiri atas. Player ID ada di bawah nama kamu.',
    passes: [P('Member Mingguan', 28500), P('Member Bulanan', 77600)],
    items: [P(5, 900), P(12, 1900), P(50, 7200), P(70, 9600), P(140, 19000), P(355, 47500), P(720, 94500), P(1450, 189000), P(2180, 283000), P(7290, 940000)] },
  { slug: 'pubg-mobile', name: 'PUBG Mobile', maker: 'Tencent Games', unit: 'UC', tone: '#4d4a26', cat: 'game', hot: true, combo: true,
    fields: [{ ...UID[0], label: 'Player ID' }], help: 'Buka game, ketuk foto profil. Player ID ada di samping nama kamu.', passes: [],
    items: [P(60, 14500), P(325, 72000), P(660, 143500), P(1800, 357000), P(3850, 713000), P(8100, 1425000)] },
  { slug: 'magic-chess', name: 'Magic Chess: Go Go', maker: 'Vizta Games', unit: 'Diamond', tone: '#43315f', cat: 'game', hot: true, combo: true,
    fields: [UID[0], { key: 'zone', label: 'Server', ph: '1234', re: /^\d{4,5}$/, err: 'Server cuma angka, 4 atau 5 digit.' }],
    help: 'Buka game, ketuk foto profil. User ID ada di bawah nama, angka dalam kurung itu Server.', passes: [P('Weekly Card', 30500)],
    items: [P(5, 1700), P(19, 6200), P(44, 13500), P(85, 25800), P(170, 51500), P(240, 72800), P(568, 168000), P(875, 257000)] },
  { slug: 'honor-of-kings', name: 'Honor of Kings', maker: 'Tencent Games', unit: 'Token', tone: '#5a4524', cat: 'game', hot: true, combo: true,
    fields: [{ ...UID[0], re: /^\d{8,20}$/, err: 'User ID cuma angka, minimal 8 digit.', ph: '1234567890123' }], help: 'Buka game, masuk ke profil. User ID ada di bawah nama kamu.', passes: [],
    items: [P(16, 3100), P(80, 14300), P(240, 42500), P(400, 70500), P(560, 98000), P(830, 141000), P(1245, 211000), P(2508, 421000)] },
  { slug: 'roblox', name: 'Roblox', maker: 'Roblox Corporation', unit: 'Robux', tone: '#3a4150', cat: 'game', hot: true, combo: false,
    fields: [{ key: 'uid', label: 'Username', ph: 'username_kamu', re: /^\w{3,20}$/, err: 'Username 3 sampai 20 huruf, angka, atau garis bawah.' }], help: 'Tulis username, bukan nama tampilan. Password nggak pernah kita minta.', passes: [],
    items: [P(80, 15500), P(400, 73500), P(800, 146000), P(1700, 291000), P(4500, 725000)] },
  { slug: 'genshin-impact', name: 'Genshin Impact', maker: 'HoYoverse', unit: 'Genesis Crystal', tone: '#2b524c', cat: 'game', combo: true,
    fields: [{ ...UID[0], label: 'UID', re: /^\d{9,10}$/, err: 'UID isinya 9 atau 10 angka.', ph: '812345678' }, server(HOYO)], help: 'UID ada di pojok kanan bawah layar game.', passes: [P('Blessing of the Welkin Moon', 70500)],
    items: [P(60, 14200), P(330, 70800), P(1090, 213000), P(2240, 427000), P(3880, 712000), P(8080, 1420000)] },
  { slug: 'honkai-star-rail', name: 'Honkai: Star Rail', maker: 'HoYoverse', unit: 'Oneiric Shard', tone: '#33406b', cat: 'game', combo: true,
    fields: [{ ...UID[0], label: 'UID', re: /^\d{9,10}$/, err: 'UID isinya 9 atau 10 angka.', ph: '812345678' }, server(HOYO)], help: 'UID ada di pojok kiri bawah layar game.', passes: [P('Express Supply Pass', 70500)],
    items: [P(60, 14200), P(330, 70800), P(1090, 213000), P(2240, 427000), P(3880, 712000), P(8080, 1420000)] },
  { slug: 'zenless-zone-zero', name: 'Zenless Zone Zero', maker: 'HoYoverse', unit: 'Monochrome', tone: '#57521f', cat: 'game', combo: true,
    fields: [{ ...UID[0], label: 'UID', re: /^\d{9,10}$/, err: 'UID isinya 9 atau 10 angka.', ph: '1300123456' }, server(HOYO)], help: 'UID ada di pojok layar dan di halaman profil.', passes: [P('Inter-Knot Membership', 70500)],
    items: [P(60, 14200), P(330, 70800), P(1090, 213000), P(2240, 427000), P(3880, 712000), P(8080, 1420000)] },
  { slug: 'wuthering-waves', name: 'Wuthering Waves', maker: 'Kuro Games', unit: 'Lunite', tone: '#2c4a5a', cat: 'game', combo: true,
    fields: [{ ...UID[0], label: 'UID', re: /^\d{9,10}$/, err: 'UID isinya 9 atau 10 angka.', ph: '900123456' }, server(['SEA', 'Asia', 'America', 'Europe', 'HMT'])], help: 'UID ada di pojok kanan bawah layar game.', passes: [P('Lunite Subscription', 71000)],
    items: [P(60, 14400), P(330, 71500), P(1090, 215000), P(2240, 430000), P(3880, 718000), P(8080, 1430000)] },
  { slug: 'cod-mobile', name: 'Call of Duty: Mobile', maker: 'Garena', unit: 'CP', tone: '#494a4e', cat: 'game', combo: true,
    fields: [{ ...UID[0], label: 'Open ID', re: /^\d{8,22}$/, err: 'Open ID cuma angka, minimal 8 digit.', ph: '12345678901234567890' }], help: 'Buka Pengaturan, lalu Hukum dan Privasi. Open ID ada di sana.', passes: [],
    items: [P(31, 4900), P(63, 9700), P(128, 19200), P(321, 47800), P(645, 95000), P(1373, 190000), P(2059, 285000), P(3564, 475000)] },
  { slug: 'fc-mobile', name: 'EA Sports FC Mobile', maker: 'EA Sports', unit: 'FC Point', tone: '#274d38', cat: 'game', combo: true,
    fields: [{ ...UID[0], re: /^\d{8,20}$/, err: 'User ID cuma angka, minimal 8 digit.', ph: '1234567890' }], help: 'Buka Pengaturan di dalam game. User ID ada di bagian bawah.', passes: [],
    items: [P(40, 5800), P(100, 13900), P(520, 69500), P(1070, 139000), P(2200, 279000), P(5750, 697000)] },
  { slug: 'steam-wallet', name: 'Steam Wallet', maker: 'Valve', unit: 'IDR', tone: '#2b4260', cat: 'voucher', voucher: true,
    fields: [], help: 'Kode voucher muncul di halaman pesanan setelah lunas.', passes: [P('Rp 12.000', 14900), P('Rp 45.000', 51500), P('Rp 60.000', 67500), P('Rp 120.000', 133000), P('Rp 250.000', 276000), P('Rp 400.000', 441000)], items: [] },
  { slug: 'google-play', name: 'Google Play', maker: 'Google', unit: 'IDR', tone: '#2f5140', cat: 'voucher', voucher: true, fields: [],
    help: 'Kode voucher muncul di halaman pesanan setelah lunas.', passes: [P('Rp 5.000', 6200), P('Rp 20.000', 21800), P('Rp 50.000', 52500), P('Rp 100.000', 103500), P('Rp 300.000', 307000)], items: [] },
  { slug: 'vidio', name: 'Vidio Premier', maker: 'Vidio', unit: 'Paket', tone: '#5b2f3b', cat: 'hiburan', voucher: true,
    fields: [], help: 'Kode langganan muncul di halaman pesanan setelah lunas.', passes: [P('Platinum 7 hari', 17500), P('Platinum 30 hari', 39000), P('Platinum 1 tahun', 279000)], items: [] },
]

// Flash sale: game, id produk, harga coret dihitung dari harga normal
export const FLASH = [
  { slug: 'mobile-legends', id: 'weekly-diamond-pass', price: 28400 },
  { slug: 'free-fire', id: '720', price: 89900 },
  { slug: 'mobile-legends', id: '568', price: 159500 },
  { slug: 'magic-chess', id: 'weekly-card', price: 28900 },
  { slug: 'pubg-mobile', id: '325', price: 68900 },
]

export const PAYMENTS = [
  { group: 'QRIS', list: [{ id: 'qris', code: 'QRIS2', name: 'QRIS', note: 'Semua bank dan e-wallet', pct: .007, flat: 0, kind: 'qr' }] },
  { group: 'E-wallet', list: [{ id: 'gopay', code: 'GOPAY', name: 'GoPay', pct: .02, flat: 0, kind: 'ewallet' }, { id: 'dana', code: 'DANA', name: 'DANA', pct: .015, flat: 0, kind: 'ewallet' }, { id: 'ovo', code: 'OVO', name: 'OVO', pct: .02, flat: 0, kind: 'ewallet' }, { id: 'shopeepay', code: 'SHOPEEPAY', name: 'ShopeePay', pct: .02, flat: 0, kind: 'ewallet' }] },
  { group: 'Virtual account', list: [{ id: 'bca', code: 'BCAVA', name: 'BCA', pct: 0, flat: 4500, kind: 'va' }, { id: 'bri', code: 'BRIVA', name: 'BRI', pct: 0, flat: 3500, kind: 'va' }, { id: 'bni', code: 'BNIVA', name: 'BNI', pct: 0, flat: 3500, kind: 'va' }, { id: 'mandiri', code: 'MANDIRIVA', name: 'Mandiri', pct: 0, flat: 3500, kind: 'va' }], min: 10000 },
  { group: 'Minimarket', list: [{ id: 'alfamart', code: 'ALFAMART', name: 'Alfamart', pct: 0, flat: 5000, kind: 'code' }, { id: 'indomaret', code: 'INDOMARET', name: 'Indomaret', pct: 0, flat: 5000, kind: 'code' }], min: 10000 },
]

export const PROMOS = [
  { code: 'DAVIN5', text: 'Diskon 5%, maksimal Rp 10.000', min: 20000, pct: .05, max: 10000 },
  { code: 'SULTAN25', text: 'Potongan Rp 25.000', min: 500000, flat: 25000 },
]

export const ARTICLES = [
  { slug: 'cara-cek-user-id', title: 'Cara lihat User ID biar nggak salah kirim', mins: 2, body: [
    'Salah satu angka bikin diamond masuk ke akun orang lain, dan biasanya nggak bisa ditarik balik. Jadi luangin sepuluh detik buat ngecek.',
    'Mobile Legends dan Magic Chess: ketuk foto profil di kiri atas. Contoh 12345678 (1234) artinya User ID 12345678 dan Server 1234.',
    'Free Fire dan PUBG Mobile: buka profil, lalu salin Player ID. Dua game ini nggak butuh server.',
    'Genshin Impact dan Honkai: Star Rail: UID kelihatan di pojok layar waktu main. Pilih juga server yang sama dengan akun kamu.',
    'Paling aman, salin ID dari game lalu tempel. Jangan ngetik dari ingatan.'] },
  { slug: 'gabung-paket-diamond', title: 'Kenapa gabungan paket kadang lebih murah', mins: 3, body: [
    'Harga per diamond nggak sama di tiap paket. Paket gede biasanya lebih murah per diamond, tapi belum tentu pas sama kebutuhan kamu.',
    'Misalnya kamu butuh 250 diamond. Beli paket 296 bikin sisa 46. Gabungan 240 ditambah dua paket 5 pas di 250 dan bisa jadi lebih murah.',
    'Di halaman order, ketik jumlah yang kamu butuhin. Kita hitung semua kombinasi dan kasih yang totalnya paling kecil.',
    'Kalau kamu main tiap hari, cek juga pass mingguan. Totalnya lebih hemat asal kamu rajin login buat klaim.'] },
  { slug: 'ciri-penipuan-topup', title: 'Ciri-ciri penipuan top up', mins: 2, body: [
    'Minta password atau kode OTP. Top up lewat User ID nggak butuh dua-duanya.',
    'Harga jauh di bawah pasaran. Selisih antar toko biasanya tipis, jadi diskon 70% patut dicurigai.',
    'Nyuruh transfer ke rekening pribadi lewat chat, padahal di web ada pembayaran otomatis.',
    'Nyuruh pasang aplikasi APK dari link. Jangan dipasang.',
    'Simpan nomor invoice tiap transaksi, karena itu bukti kamu kalau ada kendala.'] },
  { slug: 'pesanan-belum-masuk', title: 'Udah bayar tapi belum masuk? Cek ini dulu', mins: 2, body: [
    'Buka halaman Cek transaksi, lalu masukkan nomor invoice dan 4 angka terakhir WhatsApp kamu. Di situ kelihatan pesanannya lagi diproses, selesai, atau kena kendala.',
    'Kalau statusnya udah selesai, tutup gamenya sampai benar-benar keluar, lalu buka lagi. Saldo di dalam game kadang baru berubah setelah masuk ulang.',
    'Cek lagi User ID dan server di halaman pesanan. Kalau salah satu angkanya beda, diamond masuk ke akun lain.',
    'Kalau statusnya kena kendala, uang kamu tetap tercatat. Admin bakal kirim ulang atau kembalikan uangnya.',
    'Waktu menghubungi CS, siapkan nomor invoice dan bukti bayar. Jangan kirim password atau kode OTP.'] },
  { slug: 'bayar-qris-satu-hp', title: 'Cara bayar QRIS kalau cuma punya satu HP', mins: 2, body: [
    'QR-nya muncul di HP yang sama dengan aplikasi bank kamu, jadi nggak bisa langsung dipindai. Tenang, tetap bisa dibayar.',
    'Ambil screenshot kode QR di halaman pesanan. Pastikan seluruh kotaknya kelihatan dan nggak kepotong.',
    'Buka aplikasi bank atau e-wallet, pilih menu bayar QRIS, lalu cari tombol unggah dari galeri. Pilih screenshot tadi.',
    'Sebelum memasukkan PIN, cocokkan nominalnya dengan total di halaman pesanan.',
    'Balik ke halaman pesanan. Statusnya berubah sendiri setelah pembayaran diterima.'] },
  { slug: 'cara-hitung-winrate', title: 'Butuh menang berapa kali buat naikin winrate?', mins: 2, body: [
    'Makin banyak match yang udah dimainkan, makin susah winrate bergerak. Jadi target yang sama bisa butuh usaha yang jauh beda.',
    'Contoh: kamu udah main 400 match dengan winrate 52%, artinya 208 kali menang. Buat sampai 60%, kamu perlu 80 kemenangan beruntun.',
    'Kalau baru main 100 match dengan winrate yang sama, cukup 20 kemenangan beruntun.',
    'Nggak perlu hitung manual. Buka menu Kalkulator, isi total match, winrate sekarang, dan targetnya.'] },
]

export const FAQ = [
  ['Berapa lama diamond masuk?', 'Pesanan diproses otomatis begitu pembayaran lunas. Statusnya bisa kamu pantau di halaman pesanan.'],
  ['Harus daftar akun dulu?', 'Nggak. Isi ID, pilih nominal, bayar. Nomor WhatsApp cuma dipakai kalau ada kendala.'],
  ['Kalau salah isi ID gimana?', 'Pesanan yang belum dibayar bisa ditinggal, nanti kedaluwarsa sendiri. Kalau udah lunas dan masuk ke ID yang salah, biasanya nggak bisa dibatalkan.'],
  ['Apa perlu password akun game?', 'Nggak pernah. Kalau ada yang minta password atau OTP atas nama kita, itu penipuan.'],
  ['Kenapa totalnya beda dari harga paket?', 'Tiap cara bayar punya biaya sendiri. Biayanya udah kelihatan di sebelah pilihan bayar dan masuk ke total sebelum kamu pesan.'],
  ['Kode voucher dikirim ke mana?', 'Kodenya muncul di halaman pesanan setelah pembayaran lunas. Simpan nomor invoice biar bisa dibuka lagi.'],
  ['Cara cek pesanan yang lama?', 'Buka Cek transaksi, lalu masukkan nomor invoice dan 4 angka terakhir WhatsApp yang dipakai waktu pesan.'],
  ['Kalau pesanan gagal dikirim?', 'Uang kamu tetap tercatat. Kita kirim ulang, atau kembalikan sebesar nilai pesanan.'],
]
GAMES.forEach((g) => { g.icon = `/icons/${g.slug}.webp` })

export const game = (slug) => GAMES.find((g) => g.slug === slug)
export const products = (g) => [...g.passes, ...g.items]
export const priceOf = (slug, p) => p.flash ?? p.price
export const label = (g, p) => (p.qty ? `${p.qty.toLocaleString('id-ID')} ${g.unit}` : p.name)

// Draf. Sesuaikan dengan cara kerja toko kamu sebelum jualan.
export const LEGAL = [
  { slug: 'syarat', title: 'Syarat dan ketentuan', body: [
    'Dengan membuat pesanan, kamu setuju dengan ketentuan di halaman ini.',
    'Pastikan User ID, server, dan nominal udah benar sebelum bayar. Pesanan dikirim ke data yang kamu isi.',
    'Pesanan diproses otomatis setelah pembayaran lunas. Kalau server game atau supplier lagi gangguan, prosesnya bisa lebih lama.',
    'Harga bisa berubah sewaktu-waktu. Harga yang berlaku adalah harga di halaman pembayaran waktu pesanan dibuat.',
    'Pesanan yang belum dibayar sampai batas waktu akan kedaluwarsa sendiri.',
    'Nama dan ikon game milik penerbitnya masing-masing. Toko ini nggak berafiliasi dengan mereka.'] },
  { slug: 'pengembalian-dana', title: 'Pengembalian dana', body: [
    'Kalau pesanan lunas tapi gagal dikirim, kita kirim ulang atau kembalikan uangnya sebesar nilai pesanan.',
    'Hubungi CS dengan nomor invoice dan bukti bayar. Pengembalian dikirim ke rekening atau e-wallet atas nama pembeli.',
    'Pesanan yang udah masuk ke ID yang kamu isi nggak bisa dikembalikan, termasuk kalau ID-nya salah ketik.',
    'Kode voucher yang udah ditampilkan nggak bisa dikembalikan, kecuali kodenya terbukti nggak berlaku.'] },
  { slug: 'privasi', title: 'Kebijakan privasi', body: [
    'Data yang kita simpan: User ID game, server, nickname, nomor WhatsApp, dan riwayat pesanan.',
    'Data itu dipakai buat memproses pesanan dan membantu kamu kalau ada kendala.',
    'Data yang dibutuhkan diteruskan ke penyedia pembayaran dan supplier top up. Data kamu nggak dijual ke pihak lain.',
    'Kalau kamu nulis ulasan, yang tampil cuma nama game, bintang, tulisan kamu, dan nickname yang disamarkan.',
    'Kita nggak pernah minta password akun game atau kode OTP.',
    'Mau data kamu dihapus? Hubungi CS dengan nomor invoice pesanan kamu.'] },
]
