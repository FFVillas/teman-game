# Bahan untuk menulis BAB 4 — TemanGame

Dokumen ini ditulis untuk **AI lain yang tidak punya akses ke repo maupun
database**. Semua fakta di sini sudah diverifikasi langsung ke kode dan ke
database produksi pada **29 November 2026**; yang belum terverifikasi ditandai
jelas.

Cara pakai: lampirkan seluruh berkas ini ke percakapan, lalu minta draft per
sub-bab. **Jangan biarkan AI mengarang angka** — kalau sebuah angka tidak ada
di sini, angka itu belum diverifikasi, dan harus ditanyakan ke penulis.

---

# BAGIAN 0 — Dua keputusan yang harus diambil sebelum menulis

## 0.1 ⚠️ Outline BAB 4 meminta empat tujuan, BAB 1 hanya punya dua

Outline yang diminta:

```
4.1.2  hasil implementasi sesuai tujuan pertama
4.1.3  hasil implementasi sesuai tujuan kedua
4.1.4  hasil implementasi sesuai tujuan ketiga
4.1.5  hasil implementasi sesuai tujuan keempat
```

Tetapi **Google Doc terbaru (§1.4.1 Tujuan) hanya memuat dua**, kata demi kata:

> 1. Merancang dan membangun aplikasi web untuk pembentukan tim yang
>    dilengkapi sistem reputasi dan moderasi berbasis penilaian komunitas agar
>    pengguna dapat menghindari pemain toksik dan rekan yang tidak sesuai.
> 2. Merancang dan membangun logika pencocokan berbasis penyaringan dan
>    pemeringkatan kecocokan untuk meningkatkan kompatibilitas tim.

Rumusan masalahnya juga dua, berpasangan satu lawan satu dengan tujuan di atas.

**Riwayatnya:** PDF 20 November masih memuat **empat** tujuan, tetapi dalam
bentuk revisi tercoret. Di Google Doc revisinya sudah diterima dan tinggal dua.
Empat tujuan yang lama itu:

1. Mengidentifikasi dan menganalisis permasalahan pencarian rekan bermain…
2. Merancang dan membangun aplikasi web PWA dengan logika pencocokan…
3. Merancang dan membangun sistem reputasi dan moderasi…
4. Mengevaluasi sistem dari aspek kesesuaian fungsional, akurasi pencocokan,
   kepuasan pengguna, kualitas UI/UX, dan performa non-fungsional.

**Keputusannya milik penulis, bukan AI.** Dua pilihan:

| Pilihan | Akibat |
|---|---|
| **A. Ikuti BAB 1 (dua tujuan)** | BAB 4 jadi 4.1.1, 4.1.2 (tujuan 1), 4.1.3 (tujuan 2). Konsisten. **Disarankan.** |
| B. Kembalikan BAB 1 ke empat tujuan | Harus mengedit BAB 1 dan 3 juga, dan tujuan 1 (analisis) serta 4 (evaluasi) bukan "implementasi aplikasi" sehingga janggal di §4.1 |

Pada pilihan A, pemetaan fiturnya ada di **Bagian 3** dokumen ini.
Hasil evaluasi (black-box, SUS, Precision@5, non-fungsional) **bukan** isi
§4.1 — tempatnya §4.2 dan seterusnya.

## 0.2 ⚠️ Empat ketidakcocokan antara dokumen dan sistem

Keempatnya harus dibereskan sebelum BAB 4 mengklaim sesuatu, karena penguji
bisa membuka aplikasinya.

| # | Dokumen menulis | Sistem sebenarnya | Tindakan |
|---|---|---|---|
| 1 | "bermain … selama minimal **155 menit**" (§3 Pengujian Pengguna) | 15 menit | salah ketik, perbaiki jadi 15 |
| 2 | "Durasi minimal lobi … diatur menjadi **5 menit** khusus untuk sesi pengujian" | **masih 15 menit** di database | belum dikerjakan; harus diubah sebelum sesi, lalu dilaporkan apa adanya di BAB 4 |
| 3 | tag personalitas **5** (Shot Caller, PMA, Chill, Never Surrender, Flex Player) | tabel `tag` berisi **10 baris** — ada tambahan Talkative, Introverted, Humorous, Serious, Focused | aplikasi hanya menampilkan 5 (kode menyaringnya), jadi 5 baris tambahan itu mati. Bersihkan, atau jelaskan |
| 4 | "Pengujian pengguna dinyatakan berhasil apabila **seluruh tugas inti dapat diselesaikan**" | — | ini ambang **100%**. Kalau satu partisipan gagal satu tugas, pengujian dinyatakan gagal menurut kriteriamu sendiri. Pertimbangkan melunakkannya |

---

# BAGIAN 1 — TemanGame dalam satu halaman

Platform **Looking-For-Group (LFG)** berbasis Progressive Web App untuk enam
gim kompetitif. Pemain mencari rekan satu tim berdasarkan rank, role, jadwal,
dan gaya bermain, lalu dilindungi sistem reputasi yang memperlihatkan rekam
jejak perilaku **sebelum** mereka bergabung.

Alur inti:

```
Daftar → Onboarding (gim, rank, role, playstyle, tag personalitas)
   │
   ├── Pelamar : lihat daftar lobi (sudah disaring & diperingkat) → lamar
   │                → notifikasi keputusan → chat lobi → main → nilai rekan
   │
   └── Pembuat : buat lobi (kriteria rank, role, playstyle, tag) → tinjau
                   pelamar (sudah diperingkat) → terima → mulai → akhiri → nilai
   │
   └── Admin   : tinjau laporan → terbitkan sanksi → semua tercatat di audit log
```

Pembeda dari Discord/Lita/GameTree: reputasi berbasis penilaian komunitas yang
**terintegrasi dengan pencocokan**, bukan sekadar daftar teks.

---

# BAGIAN 2 — Bahan untuk 4.1.1 Spesifikasi Sistem

## 2.1 Perangkat lunak — **terverifikasi dari `package.json`**

| Komponen | Versi |
|---|---|
| Next.js (App Router) | **16.3.1** |
| React / React DOM | **19.2.4** |
| TypeScript | **5** |
| Tailwind CSS | **4** (konfigurasi CSS-first, tanpa `tailwind.config.ts`) |
| Node.js | **22.17.1** (npm 11.8.0) |
| `@supabase/supabase-js` | **2.116.0** |
| `@supabase/ssr` | **0.12.7** |
| `firebase` (klien) | **13.4.0** |
| `firebase-admin` (server) | **14.5.1** |
| ESLint | **9** |
| Vitest | **3.2.7** |

## 2.2 Infrastruktur dan layanan

| Lapisan | Teknologi | Catatan |
|---|---|---|
| Hosting aplikasi | **Vercel** | `https://teman-game.vercel.app` |
| Basis data | **Supabase (PostgreSQL)** | region dan paket: **tanyakan penulis** |
| Autentikasi | **Supabase Auth** | email+password, **Google OAuth**, **Discord OAuth** |
| Penyimpanan berkas | **Supabase Storage** | bucket `avatars` (publik), `report-evidence` (privat) |
| Realtime | **Supabase Realtime** | daftar lobi, halaman lobi, social |
| Notifikasi push | **Firebase Cloud Messaging** | pesan *data-only*, digambar service worker sendiri |
| Jembatan DB→push | **pg_net** + Supabase Vault | trigger memanggil `/api/push` |
| Kontrol versi | GitHub | migrasi dijalankan manual di SQL Editor |

## 2.3 Sifat PWA

- `manifest.webmanifest` (mode `standalone`, tema gelap)
- Service worker `public/sw.js`: **halaman selalu dari jaringan** (daftar lobi
  harus mutakhir), layar `/offline` sebagai cadangan, berkas build ber-hash
  di-cache permanen, gambar `public/` *stale-while-revalidate*. Supabase, `/api`,
  dan payload Server Component **tidak pernah** disentuh cache
- Ikon dibuat dari satu berkas mark oleh skrip, ada varian *maskable* dan
  *apple-touch-icon*
- Push hanya bekerja pada **build produksi**; di iPhone hanya setelah aplikasi
  ditambahkan ke Home Screen (iOS 16.4+)

## 2.4 Ukuran sistem — **terverifikasi**

| Hal | Jumlah |
|---|---|
| Berkas migrasi SQL | **44** |
| Tabel di database | **30** + 1 view (`lobby_member`) |
| Fungsi database (PL/pgSQL & SQL) | **70** |
| Route halaman | **45** |
| Route handler (API) | **3** (`/api/lobbies/recommended`, `/api/push`, `/auth/callback`) |
| Komponen React (`.tsx`) | **120** |
| Modul pustaka (`src/lib/*.ts`) | **40** |
| Berkas uji unit (Vitest) | 4 berkas, **40 kasus uji, seluruhnya lulus** |

## 2.5 Data master di database produksi — **terverifikasi 29 Nov 2026**

| Tabel | Baris | Isi |
|---|---|---|
| `game` | **6** | Valorant, League of Legends, Counter-Strike 2, Mobile Legends: Bang Bang, PUBG Mobile, Free Fire |
| `rank_tier` | **158** | seluruh tingkatan rank keenam gim |
| `game_role` | **14** | hanya Valorant, LoL, dan MLBB yang punya role |
| `game_modes` | **37** | mode permainan kelompok per gim |
| `tag` | **10** | lihat ketidakcocokan #3 di Bagian 0.2 — aplikasi hanya memakai 5 |

## 2.6 ❗ Yang HARUS ditanyakan ke penulis (saya tidak bisa tahu)

AI penulis draft **wajib** meminta data ini, jangan dikarang:

1. **Spesifikasi perangkat keras komputer pengembangan** — prosesor, RAM,
   penyimpanan, sistem operasi beserta versinya
2. **Perangkat pengujian** — merek/model dan versi OS dari HP Android dan
   iPhone yang dipakai menguji PWA dan push
3. **Peramban penguji** — Chrome versi berapa, Safari versi berapa
4. **Jaringan** — jenis koneksi saat pengujian (WiFi/seluler) dan kecepatannya
5. **Paket dan region Supabase** — Free/Pro, Singapore atau lainnya
6. **Paket Vercel** — Hobby atau Pro
7. **Perangkat keras partisipan** saat sesi pengujian pengguna

---

# BAGIAN 3 — Peta fitur ke tujuan (bahan 4.1.2 dan 4.1.3)

Memakai **pilihan A** (dua tujuan). Setiap baris adalah fitur nyata yang
sudah berjalan dan bisa ditangkap layarnya.

## 3.1 Tujuan 1 — aplikasi pembentukan tim dengan reputasi dan moderasi

### a. Akun, profil, dan onboarding

| Fitur | Halaman | Catatan faktual |
|---|---|---|
| Pendaftaran & masuk | `/signup`, `/login` | email+password, **Google**, **Discord** |
| Lupa & atur ulang kata sandi | `/forgot-password`, `/reset-password` | jawaban sama baik alamatnya terdaftar maupun tidak |
| Onboarding 5 langkah | `/onboarding` | gim → rank & role → tentang kamu → **playstyle & tag (wajib)** → akun tertaut |
| Profil publik | `/profile/<username>` | username, foto, playstyle, tag, reputasi, bahasa, jadwal main, usia |
| Ubah profil | `/profile/me/edit` | termasuk kartu Games untuk menambah/menghapus gim |
| Pengaturan akun | `/settings` | email, kata sandi, push per perangkat, hapus akun mandiri |

Fakta yang bisa dikutip:

- **Playstyle dan 3–5 tag personalitas wajib**, langkah lain boleh dilewati.
  Alasannya: keduanya dibaca rumus pencocokan. Penjaga di `src/proxy.ts`
  mengembalikan pengguna yang belum mengisi ke `/onboarding`
- **Usia minimal 18 tahun**, dipaksakan di database, karena pemrosesan data
  anak butuh persetujuan wali (UU 27/2022)
- **Tanggal lahir privat** di tabel terpisah `profile_private`; pengguna lain
  hanya melihat usianya
- **Foto profil** dipotong persegi dan dikecilkan ke 256×256 JPEG di peramban
  sebelum diunggah (~20–40 KB). Yang disimpan **hanya path**, bukan URL,
  dikunci CHECK ke folder milik pengguna sendiri

### b. Lobi, lamaran, dan komunikasi

| Fitur | Halaman |
|---|---|
| Daftar lobi per gim | `/lfg/<gim>` |
| Buat lobi | `/lfg/<gim>/create` |
| Halaman lobi | `/lfg/<gim>/lobby/<id>` |
| Ubah lobi | `/lfg/<gim>/lobby/<id>/edit` |
| Chat lobi layar penuh | `/lfg/<gim>/lobby/<id>/chat` |
| Pesan (DM + chat lobi) | `/messages` |
| Notifikasi | `/notifications` |

Fakta yang bisa dikutip:

- **Lima status lobi**: `live` (merekrut), `scheduled`, `started`,
  `completed` (berakhir setelah dimulai), `closed` (dibatalkan)
- **Satu pemain hanya boleh berada di satu lobi live**, boleh memegang
  beberapa lobi terjadwal
- **Seluruh penulisan lewat fungsi database**, tidak pernah INSERT langsung
  dari peramban — `create_lobby`, `apply_to_lobby`, `respond_to_application`,
  `start_lobby`, `close_lobby`, `leave_lobby`, `remove_member`,
  `invite_to_lobby`, `respond_to_invite`, `submit_review`, dan seterusnya
- **Lobi basi berakhir sendiri** setelah 6 jam (`expire_stale_lobbies`)
- **Tautan suara Discord privat** untuk anggota; kolomnya tidak bisa dibaca
  lewat API sama sekali
- **Chat lobi bersifat sementara bagi pemain** — ditutup saat lobi berakhir,
  tetapi barisnya disimpan dan bisa dibaca admin sebagai bukti laporan.
  Kebalikannya DM, yang **tidak bisa dibaca admin** sama sekali

### c. Reputasi

| Fitur | Di mana |
|---|---|
| Penilaian pasca-lobi | halaman lobi setelah berakhir |
| Riwayat pertandingan | `/profile/<user>/matches`, `/profile/<user>/matches/<id>` |
| Reputasi di kartu lobi dan profil | di mana pun pemain ditampilkan |

Aturan yang dipaksakan database, semuanya bisa dikutip:

- Lobi harus berstatus `completed` **dan** berjalan **≥ 15 menit** antara
  tombol Start dan End
- Kedua pihak harus benar-benar menjadi anggota saat lobi dimulai
- **Satu penilaian per rekan per lobi**
- **Bintang 1–2 wajib disertai alasan** dari empat pilihan (AFK, flaming,
  trolling, pelecehan verbal); bintang 3–5 **wajib tanpa** alasan
- **Penilaian anonim**: tabel `reviews` tidak punya kebijakan baca sama
  sekali. Pertanyaan "apakah saya sudah menilai dia" dijawab fungsi
  `player_matches()` yang hanya menjawab untuk pemanggilnya sendiri
- Reputasi di profil baru diperbarui setelah **seluruh anggota lobi selesai
  menilai, atau lewat 48 jam** — supaya penilai tidak bisa ditebak dari
  perubahan skor

### d. Moderasi dan konsol admin

| Fitur | Halaman |
|---|---|
| Ringkasan | `/admin` |
| Antrean laporan | `/admin/reports`, `/admin/reports/<id>` |
| Rekam jejak pemain | `/admin/players`, `/admin/players/<id>` |
| Lobi | `/admin/lobbies`, `/admin/lobbies/<id>` |
| Log audit | `/admin/audit-log` |
| Lapor pemain | `/profile/<user>/report` |

Fakta yang bisa dikutip:

- **Admin adalah akun staf terpisah**, masuk lewat `/login` biasa. Identitas
  staf adalah baris di tabel `admins`, ditambahkan manual — **tidak ada
  pendaftaran admin**
- **Diperiksa di server**: non-staf yang membuka `/admin` mendapat **404
  biasa**, bukan "akses ditolak" — supaya konsol staf tidak bisa dibedakan
  dari alamat yang memang tidak ada
- **Setiap tindakan admin adalah fungsi database** yang memeriksa pemanggil
  adalah admin, **mewajibkan alasan minimal 10 karakter**, dan menulis entri
  audit dalam transaksi yang sama. Hak tulis langsung ke tabel moderasi
  dicabut
- **Tidak ada yang dihapus**: lobi ditutup, sanksi dicabut
- **Sanksi**: peringatan dan penangguhan **1, 3, 7, atau 30 hari**. **Tidak
  ada ban permanen** (dicoret pada revisi Oktober)
- Pemain tertangguh **tidak mendapat sesi** — langsung dikeluarkan dan
  diarahkan ke `/account-restricted` yang hanya menampilkan aturan dan
  tanggal, **tidak pernah** catatan internal moderator maupun pelapor
- Alasan di balik rating 1–2 bintang bisa dilihat admin **tanpa nama
  penilai** — fungsinya memang tidak mengembalikan kolom penilai

### e. Notifikasi dan PWA

- Notifikasi adalah baris nyata di tabel `notifications`
- **Kebijakan insert hanya mengizinkan baris untuk diri sendiri**, sehingga
  notifikasi antar-pemain **ditulis database lewat trigger**, tidak pernah
  oleh peramban — pemain tidak bisa memalsukan notifikasi
- Undangan dan lamaran bisa **dijawab langsung dari notifikasi**
- Push FCM menjangkau aplikasi tertutup, per perangkat, diaktifkan di
  Settings → Notifications
- Chat punya jalur push sendiri dengan jeda **1 menit untuk DM dan 3 menit
  untuk chat lobi**, serta `tag` per percakapan supaya notifikasi terbaru
  menggantikan yang lama

## 3.2 Tujuan 2 — logika pencocokan berbasis penyaringan dan pemeringkatan

Dua tahap, persis seperti BAB 3.

### Tahap 1 — penyaringan (hard filter)

Dijalankan **di server**, bukan di peramban:

1. **Gim** — mutlak
2. **Rentang rank yang diterima lobi** — gabungan rentang yang ditetapkan
   pembuat lobi dengan aturan party gim itu sendiri, dihitung dari siapa yang
   **sudah ada di dalam lobi**
3. **Penyaring opsional pilihan pemain** — region, mode, rank, role, pencarian
   teks. Semuanya hidup di URL (`?q=&region=&mode=&rank=&role=&sort=`)

Catatan penting: **role bersifat opsional, bukan penyaring mutlak** — lobi
yang tidak menyebut role selalu ikut tampil. Ini perubahan dari draft lama
yang memperlakukan role sebagai variabel mutlak ketiga.

### Tahap 2 — pemeringkatan

Skor kecocokan `S_total`, **tidak pernah ditampilkan ke pemain** — yang
terlihat hanya urutannya.

```
S_total = 0,40·P + 0,28·R + 0,32·T                          (Persamaan 3.1)
S_total = (0,40·P + 0,28·R) / 0,68      bila |B| = 0         (Persamaan 3.15)
```

**Bobotnya dihitung dari kuesioner, bukan dipilih**: pada Gambar L2.9, gaya
bermain disebut 81 responden, kecocokan personalitas 65, sikap positif 57;
masing-masing dibagi total 203 menghasilkan 0,399, 0,320, dan 0,281.

Komponennya:

| Simbol | Arti | Rumus |
|---|---|---|
| `P` | kecocokan gaya bermain | `1 − |Pa − Pb| / 4`, skala Likert 1–5 |
| `R` | reputasi, sudah dinormalisasi | `(R* − 1) / 4`, min-max |
| `R_lobi` | reputasi lobi | rata-rata R seluruh anggota saat itu |
| `T` | kecocokan tag personalitas | `Σ s_t / |B|`, dengan `|B| ≤ 3` |
| `s_t` | kekuatan tag | dinormalisasi terhadap suara terbanyak tag pengguna itu |

**Sifat dua arah (reciprocal)**: saat pelamar melihat daftar lobi, `R` adalah
`R_lobi`; saat pembuat lobi meninjau daftar pelamar, `R` adalah reputasi
pelamar itu sendiri.

`R*` dihitung lewat empat tahap di database: koreksi bias penilai
(*mean-centering*), pembobotan rating, pembatasan jendela **25 rating
terakhir**, lalu rata-rata Bayesian berbobot dengan `m = 3` dan `C = 5`.

**Tidak ada lagi pengali `M_rank`.** Rank sepenuhnya menjadi penyaring.
Alasannya ditulis di kode: mengalikan skor dengan jarak rank menghukum
kandidat yang justru sudah diterima pembuat lobi, dan membalik temuan survei
yang jadi dasar skripsi — playstyle penting bagi 81,8% responden, skill hanya
40,4%.

**Verifikasi:** kedua contoh perhitungan yang dicetak di BAB 3 sudah menjadi
kasus uji otomatis, dan keduanya lulus — `P = R = 0,75` tanpa tag menghasilkan
**0,75**, dan dengan `T = 1` menghasilkan **0,83**.

Fitur yang memakai mesin ini: daftar lobi di `/lfg/<gim>`, pemeringkatan
daftar pelamar di halaman lobi, dan pemilih undangan pemain.

---

# BAGIAN 4 — Inventaris teknis

## 4.1 Daftar 30 tabel menurut perannya

| Kelompok | Tabel |
|---|---|
| Akun & profil | `profiles`, `profile_private`, `admins` |
| Data master gim | `game`, `rank_tier`, `game_role`, `game_modes` |
| Gim milik pemain | `user_game_mapping`, `user_game_roles` |
| Tag personalitas | `tag`, `user_tag` |
| Lobi | `lobby`, `lobby_required_role`, `lobby_tag`, `applications`, `lobby_invites`, view `lobby_member` |
| Komunikasi | `lobby_messages`, `direct_messages`, `notifications` |
| Sosial | `friendships`, `blocks` |
| Reputasi | `reviews`, `review_tag` |
| Moderasi | `reports`, `sanction`, `sanction_reports`, `admin_actions` |
| Push | `push_tokens`, `push_throttle` |
| Konten | `news` |

Nama tabel **sudah mengikuti penamaan skripsi** (`game`, `lobby`,
`rank_tier`, `game_role`, `lobby_required_role`), hasil migrasi penamaan.

## 4.2 Bukti bahwa keamanannya nyata — hasil probe database live

Diuji dengan kunci publik anonim terhadap database produksi:

| Hasil | Tabel |
|---|---|
| **Terbuka untuk publik** (200) | `profiles`, `game`, `rank_tier`, `game_role`, `game_modes`, `user_game_mapping`, `user_game_roles`, `tag`, `user_tag`, `lobby_tag`, `lobby_required_role`, `applications`, `lobby_member`, `news` |
| **Ditolak** (42501 permission denied) | `admins`, `reports`, `sanction`, `sanction_reports`, `admin_actions`, `profile_private`, `notifications`, `direct_messages`, `blocks`, `friendships`, `lobby_messages`, `lobby_invites`, `reviews`, `review_tag`, `push_tokens`, `push_throttle` |

Ini bisa dipakai di BAB 4 sebagai bukti bahwa **Row Level Security benar-benar
berlaku**, bukan sekadar diklaim. Tabel `lobby` sendiri menolak `select=*`
karena kolom tautan suaranya tidak diberi hak baca — hak akses diberikan
**per kolom**, bukan per tabel.

---

# BAGIAN 5 — Daftar tangkapan layar yang perlu diambil

Sub-bab implementasi umumnya adalah gambar beserta keterangannya. Ini daftar
belanjanya. **Ambil dalam keadaan database sudah di-seed** supaya daftarnya
tidak kosong, dan **sensor email atau nama asli** yang muncul.

## Untuk 4.1.2 (tujuan 1)

| # | Layar | Yang harus terlihat |
|---|---|---|
| 1 | `/` halaman depan | grid enam gim di atas lipatan |
| 2 | `/signup` | tombol Google dan Discord **dan** form email |
| 3 | `/onboarding` langkah playstyle | skala 1–5 dan pilihan tag, tombol lanjut nonaktif sebelum terisi |
| 4 | `/profile/me` | reputasi, tag, jadwal main, kartu per gim |
| 5 | `/profile/me/edit` | kartu Games dengan rank, role favorit berbintang |
| 6 | `/lfg/valorant` | daftar lobi dengan badge rentang rank |
| 7 | `/lfg/valorant/create` | kriteria: mode, ukuran grup, rentang rank, role, tag, jadwal |
| 8 | halaman lobi (sisi pembuat) | roster, slot kosong, daftar pelamar |
| 9 | panel chat lobi | pesan pemain dan baris sistem |
| 10 | dialog penilaian | bintang, pilihan alasan saat 1–2 bintang |
| 11 | `/profile/<user>/matches` | riwayat pertandingan, mana yang belum dinilai |
| 12 | `/notifications` | lamaran masuk dengan tombol Terima/Tolak |
| 13 | `/messages` | chat lobi di atas, DM di bawah |
| 14 | `/social/discover` | daftar pemain |
| 15 | `/profile/<user>/report` | form laporan dengan unggah bukti |
| 16 | `/admin` | ringkasan konsol |
| 17 | `/admin/reports/<id>` | kasus laporan + kartu alasan rating rendah **tanpa nama penilai** |
| 18 | dialog terbitkan sanksi | pilihan durasi, kolom alasan wajib |
| 19 | `/admin/audit-log` | entri audit |
| 20 | `/account-restricted` | yang dilihat pemain tertangguh |
| 21 | PWA terpasang di HP | ikon di home screen |
| 22 | notifikasi push masuk | di Android dan iPhone |
| 23 | `/offline` | layar saat tanpa koneksi |

## Untuk 4.1.3 (tujuan 2)

| # | Layar | Yang harus terlihat |
|---|---|---|
| 24 | `/lfg/<gim>` dengan penyaring aktif | URL-nya ikut terlihat, menunjukkan penyaring ada di alamat |
| 25 | dropdown penyaring rank | pilihan "Fits my rank", "All ranks", per tier |
| 26 | dialog lamar saat rank tidak memenuhi | tombol nonaktif **beserta alasannya** |
| 27 | daftar pelamar terurut | pembuat lobi melihat urutan, **bukan** skor |
| 28 | pemilih undangan pemain | urutan "Recommended" |
| 29 | dua lobi berdampingan | menunjukkan urutan berubah mengikuti profil |

**Saran kuat:** untuk 4.1.3, satu tabel yang memperlihatkan perhitungan
`S_total` untuk 2–3 lobi nyata (nilai P, R, T, dan hasilnya) jauh lebih
meyakinkan daripada tangkapan layar saja. Angkanya bisa diambil dari
`/api/lobbies/recommended?game=<slug>`.

---

# BAGIAN 6 — Yang TIDAK dibangun

BAB 4 dan 5 harus menyebut ini. Menyembunyikannya adalah risiko terbesar,
karena penguji bisa mencoba aplikasinya sendiri. Semuanya sudah tercatat di
`docs/thesis-divergences.md` (32 baris divergensi).

| Hal | Keadaan |
|---|---|
| **Integrasi API resmi gim** | tidak ada. Rank dideklarasikan sendiri — sudah dinyatakan di ruang lingkup |
| **Voice chat dalam aplikasi** | tidak ada, sesuai ruang lingkup; lobi hanya menyematkan tautan Discord |
| **Deteksi toksisitas otomatis** | tidak ada, sesuai ruang lingkup |
| **`connected_accounts`** | tabelnya tidak dibuat. Kartu "Connected accounts" di profil masih placeholder. Dicoret dari ruang lingkup pada revisi Oktober |
| **Analisis sensitivitas bobot ±0,10** | dijanjikan BAB 3, **belum dikerjakan** |
| **Hitungan belum dibaca untuk chat lobi** | badge di navbar hanya menghitung DM |
| **`ban` permanen** | sengaja dihapus; hanya peringatan dan penangguhan berdurasi |
| **Halaman berita** | hanya ada untuk Valorant, isinya data contoh |

Satu celah keamanan yang diketahui dan sebaiknya ditulis jujur di BAB 5
sebagai saran pengembangan: **tab yang sudah terbuka milik pemain yang baru
ditangguhkan masih bisa memanggil API sampai tokennya kedaluwarsa** (paling
lama satu jam).

Dua celah lain yang ditemukan saat audit dan belum ditangani:

- **Pesan langsung (DM) tidak dibatasi lajunya sama sekali** — hanya dibatasi
  panjang 2000 karakter. Chat lobi sudah dibatasi 30 pesan per menit
- **Memblokir seseorang tidak menghentikan DM-nya.** Blokir saat ini hanya
  memutus pertemanan dan menyembunyikan orang itu dari Discover

---

# BAGIAN 7 — Status pengujian saat ini

| Pengujian | Status |
|---|---|
| **Unit test (Vitest)** | ✅ 40 kasus, 4 berkas, seluruhnya lulus. Mencakup rumus rekomendasi, penyaringan dan pengurutan daftar lobi, serta perhitungan reputasi |
| **Black-box** | ✅ dinyatakan selesai oleh penulis. **Minta hasilnya** — jumlah kasus uji, berapa lulus/gagal, dan RTM-nya |
| **Pengujian pengguna + SUS** | ⬜ belum. Naskah sesinya ada di `docs/uat-script.md` |
| **Non-fungsional (k6, Lighthouse, push)** | ⬜ belum |
| **Matching Accuracy (Precision@5)** | ⬜ belum |
| **Evaluasi UI/UX** | ⬜ belum |

⚠️ Jalankan **Precision@5 setelah perbaikan bobot 20 November 2026**. Bobot
sebelumnya 0,40/0,30/0,30 dan kini 0,40/0,28/0,32; angka yang diambil dengan
bobot lama tidak sah dilaporkan.

---

# BAGIAN 8 — Aturan menulis untuk AI penyusun draft

1. **Jangan mengarang angka.** Kalau sebuah angka tidak ada di dokumen ini,
   tanyakan. Ini skripsi — angka salah lebih buruk daripada angka kosong.
2. **Jangan mengarang nama berkas atau fungsi.** Semua nama di dokumen ini
   nyata dan terverifikasi; di luar itu, jangan sebut.
3. **Bedakan "sudah dibangun" dari "dijanjikan".** Bagian 6 adalah daftar
   yang belum ada.
4. **§4.1 adalah implementasi, bukan evaluasi.** Hasil SUS, black-box, dan
   Precision@5 bukan isi §4.1.
5. **Bahasa Indonesia baku**, istilah teknis asing dicetak miring saat pertama
   muncul, lalu konsisten.
6. **Setiap gambar wajib punya nomor, keterangan, dan dirujuk di teks**
   ("…seperti ditunjukkan pada Gambar 4.x").
7. **Jangan menulis "%" setelah skor SUS.** 68 bukan 68 persen.
8. **Selesaikan dulu keputusan di Bagian 0.1** sebelum menulis satu paragraf
   pun — jumlah sub-bab bergantung padanya.
