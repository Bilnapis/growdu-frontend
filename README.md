# GrowDu Frontend

Dashboard operasional GrowDu yang dibangun dengan React 18, Vite, TypeScript,
React Router, dan TanStack Query.

Untuk deployment Docker production bersama backend dan MySQL, ikuti
[panduan Docker VPS](../growdu-backend/docs/deploy-docker.md).
Image frontend memakai Caddy untuk file statis, reverse proxy API, dan HTTPS.
`VITE_API_BASE_URL` wajib berupa URL HTTPS absolut saat build; Compose production
mengisinya dari domain aplikasi. Perubahan domain memerlukan rebuild image.

## Menjalankan project

```bash
npm install
cp .env.example .env.local
npm run dev
```

Di PowerShell, gunakan `Copy-Item .env.example .env.local` untuk menyalin file
environment.

## Pengaturan bimbel

`/settings` mengarah ke `/settings/bimbel` untuk mengubah logo, nama, kontak,
website, dan alamat. `/settings/theme` menyediakan lima preset, slider hue,
input HEX, dan preview. Owner serta operator berizin `settings` dapat menyimpan.
Tema tersimpan di backend per bimbel dan berlaku pada dashboard serta tentor;
draft warna hanya berlaku di preview sampai penyimpanan berhasil. Data tenant
diambil ulang ketika jendela kembali aktif setelah cache menjadi stale.

Logo menerima PNG/JPEG maksimal 2 MB dengan crop 1:1. Website tanpa protokol
dinormalisasi menjadi HTTPS. Perubahan identitas dan tema dikirim secara
terpisah agar tidak saling menimpa. Route `/settings/users` tetap tersedia.

Deploy migration/backend pengaturan terlebih dahulu sebelum frontend.
Verifikasi UI dilakukan pada 375, 768, 1280, dan 1440 px, termasuk keyboard,
preview warna terang, gagal simpan, refresh, pergantian bimbel, dan dialog crop.

## Perintah

- `npm run dev` — menjalankan development server.
- `npm run typecheck` — memeriksa tipe TypeScript.
- `npm run lint` — menjalankan ESLint.
- `npm run build` — type-check dan membuat production bundle.
- `npm run preview` — meninjau hasil production build.

## Struktur source

```text
src/
├── app/          # Router dan provider tingkat aplikasi
├── components/   # Komponen presentasional reusable
├── hooks/        # Custom hooks dan query hooks
├── lib/          # Client, formatter, dan utility
├── pages/        # Komponen route-level
└── styles/       # Design tokens dan global styles
```

Dokumentasi desain berada di `docs/ui-ux/`. Tambahkan fitur per domain tanpa
menaruh business logic di komponen presentasional.

## PWA tentor

Production build menghasilkan manifest dan service worker. Buka **Profil →
Aplikasi GrowDu** untuk memasang. Pada Android/desktop yang mendukung prompt,
**Install GrowDu** membuka konfirmasi browser. Pada iPhone/iPad, **Lihat Cara
Memasang** menjelaskan menu Safari **Bagikan → Tambah ke Layar Utama**. Browser
internal WhatsApp/Instagram perlu membuka tautan di browser perangkat terlebih
dahulu. Status **Terinstal** menunjukkan aplikasi sedang berjalan standalone;
ketiadaan prompt di tab browser tidak membuktikan aplikasi sudah terpasang.

Nama/logo instalasi memakai GrowDu untuk seluruh tenant. Warna kartu mengikuti
tema tenant. Home screen membuka `/tutor/dashboard`; sesi yang berakhir diarahkan
ke login sesuai guard aplikasi.

### Build dan verifikasi

Jalankan `npm run typecheck`, `npm run lint`, `npm run build`, lalu `npm run preview`.
Service worker hanya aktif pada production build. Localhost dapat digunakan untuk
pengujian desktop; pengujian HP membutuhkan origin HTTPS dengan sertifikat yang
dipercaya perangkat, bukan HTTP IP LAN. Gunakan origin yang stabil karena
perubahan domain/IP mengubah identitas instalasi dan penyimpanan browser.

Caddy menyajikan `/sw.js`, `/workbox-*.js`, `/manifest.webmanifest`, dan `/icons/*`
secara langsung dengan revalidasi cache. File PWA yang tidak ada menghasilkan
404, bukan HTML fallback. Aset build dengan hash tetap memakai cache immutable.

Uji pada Android Chrome, iPhone Safari, serta desktop Chrome/Edge:

- Pasang melalui Profil, batalkan dialog, coba petunjuk manual, dan buka ikon home
  screen. Periksa nama, ikon, standalone, login, serta deep link setelah refresh.
- Pada viewport 320–430 px, periksa overflow, safe area, fokus keyboard, dan fokus
  kembali ke tombol setelah dialog ditutup.
- Kunjungi saat online, lalu matikan jaringan dan buka ulang. Tampilan dasar serta
  pesan offline tersedia; data operasional baru tetap membutuhkan internet.
- Coba kirim laporan saat offline: operasi gagal tanpa antrean pengiriman otomatis.
  Logout dan pergantian akun harus tetap membersihkan cache Query akun sebelumnya.
- Deploy build berikutnya saat halaman laporan terbuka. Halaman tidak reload
  otomatis. Buka Profil dan pilih **Perbarui aplikasi → Perbarui** setelah pekerjaan
  tersimpan; tombol pembaruan dinonaktifkan saat mutation berlangsung atau offline.
- Periksa Cache Storage: hanya aset aplikasi, tanpa respons API, unggahan,
  rekening, penggajian, atau data siswa. Jalur administrasi tidak memakai fallback.

### Offline, pembaruan, dan pemulihan

Service worker melakukan precache aset build dan ikon, tanpa runtime cache API.
Data TanStack Query yang sudah ada di memori bisa tetap terlihat saat koneksi
terputus; banner offline menandakan data tersebut belum diperbarui. Tidak ada
persistensi data operasional atau sinkronisasi laporan offline.

Pembaruan diperiksa saat halaman kembali aktif. Versi yang menunggu aktivasi
muncul pada kartu Profil; hanya tab yang menyetujui pembaruan yang dimuat ulang.
Cache versi lama dibersihkan oleh lifecycle service worker. Untuk rollback,
deploy ulang build sebelumnya lalu lakukan pembaruan melalui Profil.

Jika instalasi/cache bermasalah, tutup aplikasi, buka situs di browser, lalu muat
ulang saat online. Untuk diagnosis desktop, gunakan DevTools → Application →
Service Workers/Cache Storage. Unregister worker atau bersihkan **cache aset PWA**
hanya sebagai pemulihan terakhir; penghapusan seluruh site data juga menghapus
sesi login. Setelahnya buka kembali situs secara online agar worker terdaftar.

Tooling PWA dipin pada versi yang kompatibel dengan Vite 7. Override `glob` hanya
berlaku di bawah `workbox-build`, memakai versi yang telah memperbaiki advisory
pemilihan file; perubahan ini diverifikasi dengan build dan daftar precache.
Periksa kembali override tersebut saat memperbarui Workbox.
