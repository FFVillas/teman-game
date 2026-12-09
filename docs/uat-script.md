# Naskah UAT, SUS, dan evaluasi UI/UX

Dokumen kerja untuk hari-H. Dirancang untuk dicetak dan dibawa ke sesi.

Rencana besarnya ada di [`test-plan.md`](test-plan.md); ini bagian "apa yang
diucapkan, bagaimana partisipan ditempatkan, dan apa yang diisi".

12 partisipan = **6 sesi berpasangan**, satu pasangan per gim. Sesuai draft
proposal 20 November 2026 §3: 12 partisipan purposive, dua pemain aktif per
gim, 8 butir Eight Golden Rules dan 5 butir kepuasan per fitur, SUS versi
Sharfina & Santoso (2016), diterima bila penyelesaian tugas ≥ 80% dan SUS ≥ 68.

---

## 1. Hal yang menentukan susunan sesi

**Lima belas menit itu dihitung dari tombol, bukan dari pertandingan.**

Syarat database (`20261116000200_reviews.sql`):

```sql
and l.status = 'completed'
and l.closed_at - l.started_at >= interval '15 minutes'
```

Yang diukur adalah jarak antara pembuat lobi menekan **Start lobby** dan
menekan **End lobby**. Aplikasi tidak tahu — dan tidak peduli — apakah kalian
benar-benar bermain. Tiga akibat praktis:

1. **Tekan Start lobby seawal mungkin**, begitu pelamar diterima. Jam 15 menit
   mulai dari situ, dan sisa sesi berjalan di dalamnya. Tidak ada waktu
   menunggu kosong.
2. **Lobi harus di-End, bukan di-Cancel.** Hanya status `completed` yang
   membuka rating; lobi yang dibatalkan tidak akan pernah bisa dinilai.
3. **Kalau pertandingannya batal, sesi tetap jalan.** Start → kerjakan tugas
   lain → End setelah lewat 15 menit → rating tetap terbuka. Catat di lembar
   observasi bahwa pertandingannya tidak jadi, supaya laporannya jujur.

**Dan keduanya harus saling menilai.** Reputasi di profil baru diperbarui
setelah seluruh anggota lobi selesai menilai (atau lewat 48 jam). Karena ini
uji berpasangan, begitu A menilai B dan B menilai A, angkanya langsung
berubah — perlihatkan ke partisipan, itu momen "oh, jadi begini maksudnya".

---

## 2. Berpasangan itu bagaimana: ngobrol, diam, atau tukeran?

Ini pertanyaan terpenting dalam merancang sesinya, dan jawabannya menentukan
apakah angka-angkamu sah.

### Aturannya

> **Mereka duduk terpisah dan tidak boleh saling membantu soal aplikasinya.
> Satu-satunya cara mereka berkomunikasi selama tugas adalah lewat fitur chat
> di dalam aplikasi.**
>
> Masing-masing *think-aloud* kepada **moderatornya sendiri**, bukan kepada
> pasangannya.

Ini **bukan** *co-discovery testing* (dua orang mengerjakan satu tugas bersama
sambil berdiskusi). Di TemanGame keduanya mengerjakan **sisi yang berbeda dari
satu alur** — satu pembuat lobi, satu pelamar. Itu jenis yang berbeda.

### Empat alasan, dan semuanya akan ditanya penguji

1. **Terpisah itu justru lebih realistis.** Seluruh premis produkmu adalah
   mempertemukan orang yang **belum saling kenal**. Dua pemain yang
   benar-benar memakai TemanGame tidak sedang duduk bersebelahan. Kalau
   partisipanmu duduk berdampingan dan mengobrol, yang kamu uji adalah skenario
   yang tidak ada di dunia nyata.

2. **Fitur chat-nya ikut diuji.** Tugas T3 menyebut tegas *"berkomunikasi
   melalui chat lobi"*. Kalau mereka bisa tinggal menoleh dan bicara, chat-nya
   tidak akan dipakai — dan kamu kehilangan pengukuran atas fitur yang
   dijanjikan proposal.

3. **Task completion rate jadi tidak sah kalau saling bantu.** Proposalmu
   menghitung keberhasilan **per partisipan**, dengan ambang 80%. Kalau A
   memberi tahu B "klik yang di pojok kanan", keberhasilan B bukan lagi
   keberhasilannya sendiri, dan angka 80% kehilangan arti.

4. **Jumlah kesalahan dan waktu penyelesaian ikut rusak.** Keduanya data
   untuk *time to learn*, *speed of performance*, dan *rate of errors* di
   evaluasi UI/UX. Satu petunjuk dari pasangan bisa memotong setengah waktunya.

### Satu pengecualian

**Saat pertandingannya berlangsung, mereka boleh ngobrol biasa** — lewat voice
chat, atau langsung kalau sekamar. Pertandingan itu bukan tugas usability;
tidak ada yang diukur di situ. Aturan diam hanya berlaku saat T1–T4 berjalan.

### Kalau mereka berteman (dan kemungkinan besar iya)

Sampling-nya purposive, jadi pasangannya hampir pasti sudah saling kenal.
Godaan untuk saling membantu jadi besar. Katakan di depan, sekali, dengan
alasannya — orang menurut kalau tahu kenapa:

> "Nanti kalian berdua pakai aplikasi yang sama tapi dari sisi berbeda. Tolong
> **jangan saling bantu soal aplikasinya** — kalau bingung, bingung saja, itu
> justru yang mau kami temukan. Kalau mau ngobrol, pakai chat di dalam
> aplikasinya, karena itu salah satu yang kami uji. Nanti pas mainnya, bebas."

Kalau tetap terjadi, **catat di lembar observasi** dan tandai tugas itu
sebagai dibantu. Lebih baik satu tugas gugur daripada seluruh angkanya
meragukan.

### Tukeran peran: ya, dan proposal memintanya

> *"satu partisipan berperan sebagai pembuat lobi dan yang lain sebagai
> pelamar, kemudian peran tersebut ditukar."*

Jadi dua ronde:

| | Ronde 1 | Ronde 2 |
|---|---|---|
| Partisipan A | **T3** buat lobi, kelola lamaran | **T2** cari & lamar |
| Partisipan B | **T2** cari & lamar | **T3** buat lobi, kelola lamaran |

**T1 dikerjakan keduanya di awal**, paralel. **T4 cukup sekali**, di ronde 1
— mereka sudah bermain bersama dan sudah saling menilai; ronde 2 tidak perlu
pertandingan kedua.

---

## 3. Penataan ruangan

Tiga pilihan, dari yang terbaik:

| Penataan | Moderator | Catatan |
|---|---|---|
| **Dua ruang terpisah** | 2 | Paling bersih. Paling mirip keadaan nyata |
| **Satu ruang, duduk membelakangi, pakai headphone** | 2 | Paling praktis. Layar tidak saling terlihat |
| Satu ruang, satu moderator | 1 | Bisa, tapi **tugasnya harus digilir** — kamu tidak bisa mengamati dan menghitung waktu dua orang sekaligus |

Dengan dua moderator, T1 bisa dikerjakan **paralel** dan sesinya hemat 10
menit. Dengan satu moderator, T1 digilir dan sesinya jadi ±95 menit.

Sepakati dulu antar moderator: **apa yang dihitung sebagai "kesalahan"**.
Usulan: setiap klik yang tidak membawa partisipan lebih dekat ke tujuan tugas
— salah menu, mundur, mengisi kolom yang keliru. Kalau definisinya berbeda
antar moderator, angkanya tidak bisa digabung.

---

## 4. Susunan sesi (±80 menit per pasangan, dua moderator)

| Menit | Kegiatan | Siapa |
|---|---|---|
| 0–10 | Pembukaan, persetujuan, **pra-tes harapan** | keduanya |
| 10–20 | **T1** daftar + lengkapi profil | keduanya, paralel |
| 20–32 | **T3** A membuat lobi · **T2** B mencari & melamar | A memimpin |
| ~30 | **A menekan Start lobby** ← jam 15 menit mulai | A |
| 32–52 | Bermain satu pertandingan bersama (boleh ngobrol) | keduanya |
| 52–58 | **A menekan End lobby** · **T4** saling menilai | keduanya |
| 58–68 | **Ronde 2** — B membuat lobi, A melamar | B memimpin |
| 68–76 | **SUS** + kepuasan per fitur + Eight Golden Rules | keduanya |
| 76–83 | **Precision@5** | keduanya |
| — | Jadwalkan sesi kedua 3–7 hari lagi | |

---

## 5. Naskah moderator

> Kalimat dalam kutip boleh dibaca apa adanya. Yang dalam kurung adalah
> instruksi, jangan dibacakan.

### 5.1 Pembukaan

> "Terima kasih sudah bersedia. Ini penelitian skripsi tentang aplikasi
> pencari rekan bermain bernama TemanGame.
>
> **Yang diuji aplikasinya, bukan kalian.** Kalau ada yang membingungkan atau
> kalian tidak tahu harus klik apa, itu justru temuan paling berharga buat
> kami. Tidak ada jawaban salah.
>
> Saya akan memberi beberapa tugas. **Tolong ceritakan apa yang kalian
> pikirkan sambil mengerjakan** — apa yang dicari, apa yang diharapkan
> terjadi.
>
> Kalian berdua akan memakai aplikasi yang sama tapi dari sisi berbeda: satu
> membuat lobi, satu melamar, nanti ditukar. **Tolong jangan saling bantu soal
> aplikasinya.** Kalau mau berkomunikasi, pakai fitur chat di dalam
> aplikasinya — itu salah satu yang kami uji. Nanti pas mainnya, bebas ngobrol.
>
> Selama tugas saya mungkin tidak menjawab pertanyaan, bukan karena tidak mau,
> tapi karena saya perlu tahu apa yang terjadi kalau kalian memakainya
> sendirian di rumah. Setelah semua tugas selesai, silakan tanya apa saja.
>
> Sesi ini akan direkam layarnya untuk analisis, dan data kalian anonim di
> laporan. Bersedia?"

(Tunggu persetujuan sebelum mulai merekam.)

### 5.2 Pra-tes harapan — sebelum melihat aplikasinya

> "Sebelum mulai, lima pertanyaan singkat tentang **harapan** kalian terhadap
> aplikasi pencari rekan bermain pada umumnya. Belum tentang TemanGame."

(Berikan lembar §8.1. Harus diisi **sebelum** melihat aplikasinya, supaya
jawabannya tidak terwarnai.)

### 5.3 Selama tugas — tiga aturan

| Partisipan berkata | Moderator menjawab |
|---|---|
| "Ini harus klik apa ya?" | *"Kalau saya tidak ada di sini, kira-kira Anda akan apa?"* |
| "Ini bener nggak?" | *"Menurut Anda bagaimana?"* |
| "Kok nggak bisa?" | (diam dulu 10 detik, catat, baru bantu kalau benar-benar buntu) |

**Catat setiap kali kamu terpaksa membantu.** Tugas yang selesai dengan
bantuan dihitung **gagal** untuk task completion rate. Kalau ini dilonggarkan,
ambang 80% jadi tidak berarti.

### 5.4 Penutup tiap tugas

> "Oke, tugas ini selesai. Dari 1 sampai 5, seberapa mudah tadi?"

(Catat angkanya. Jangan berdebat kalau rendah — cukup tanya *"apa yang bikin
susah?"* dan catat.)

### 5.5 Penutup sesi

> "Sekarang dua kuesioner singkat. Yang pertama kuesioner standar yang dipakai
> banyak penelitian, jadi beberapa pertanyaannya terdengar mirip — itu memang
> disengaja. **Jawab dengan kesan pertama**, tidak perlu lama dipikir.
>
> Dan terakhir: **3 sampai 7 hari lagi** saya minta waktu sekitar 15 menit
> untuk mengulang dua tugas saja, tanpa penjelasan ulang. Justru itu yang mau
> kami ukur."

---

## 6. Kartu tugas

Cetak satu per kartu. Berikan **satu per satu** — partisipan yang membaca
tugas berikutnya akan menyiapkan diri dan merusak ukuran waktu.

> **T1 — Daftar dan lengkapi profil**
>
> "Anda baru dengar soal TemanGame dan ingin mencoba. Buat akun, lalu isi
> profil sampai aplikasinya menganggap Anda siap mencari tim."
>
> *Berhasil bila:* akun dibuat, onboarding tuntas (playstyle + 3–5 tag), sampai
> di halaman LFG.
> *Diamati:* apakah ia paham kenapa playstyle dan tag tidak bisa dilewati.

> **T2 — Cari dan lamar lobi**
>
> "Anda ingin main sekarang. Cari satu lobi yang menurut Anda cocok, lalu minta
> bergabung. Setelah itu tunggu jawabannya."
>
> *Berhasil bila:* lamaran terkirim, dan ia **menyadari sendiri** notifikasi
> diterima/ditolak tanpa diberi tahu.
> *Diamati:* apa alasannya memilih lobi itu — data kualitatif untuk rekomendasi.

> **T3 — Buat lobi dan kelola lamaran**
>
> "Sekarang sebaliknya. Buat lobi untuk gim Anda, tentukan kriteria rekan yang
> dicari, terima pelamar yang masuk, lalu sapa dia lewat chat."
>
> *Berhasil bila:* lobi dibuat, satu pelamar diterima, minimal satu pesan
> terkirim.
> *Diamati:* apakah ia menemukan pengaturan rentang rank dan tag yang dicari,
> atau melewatinya begitu saja.
>
> ⚠️ **Moderator: pastikan Start lobby ditekan di sini.**

> **T4 — Nilai rekan setim**
>
> "Pertandingan selesai dan lobi sudah ditutup. Beri penilaian untuk rekan
> tadi, sejujurnya."
>
> *Berhasil bila:* penilaian tersimpan.
> *Diamati:* apakah ia paham penilaiannya anonim; kalau memberi 1–2 bintang,
> apakah ia paham alasannya wajib dipilih.
>
> Setelah keduanya menilai, buka profil masing-masing — reputasinya sudah
> berubah. Perlihatkan.

---

## 7. Lembar observasi (satu per partisipan)

```
Partisipan: P__      Gim: __________      Peran ronde 1: Leader / Pelamar
Tanggal: __________  Moderator: __________

┌──────┬─────────┬──────────┬──────────┬───────────┬──────────────────────┐
│ Tugas│ Selesai │ Waktu    │ Jml      │ Dibantu?  │ Catatan              │
│      │ sendiri?│ (mnt:dtk)│ kesalahan│ (ya=gagal)│                      │
├──────┼─────────┼──────────┼──────────┼───────────┼──────────────────────┤
│ T1   │  Y / T  │          │          │  Y / T    │                      │
│ T2   │  Y / T  │          │          │  Y / T    │                      │
│ T3   │  Y / T  │          │          │  Y / T    │                      │
│ T4   │  Y / T  │          │          │  Y / T    │                      │
└──────┴─────────┴──────────┴──────────┴───────────┴──────────────────────┘

Kemudahan per tugas (1–5):  T1 __  T2 __  T3 __  T4 __

Lobi: Start __:__   End __:__   Selisih ____ menit   (harus ≥ 15)
Pertandingan benar-benar dimainkan?  Ya / Tidak — alasan: ______________
Pernah saling bantu di luar chat?    Ya / Tidak — tugas mana: __________

Kutipan menarik (tulis apa adanya, jangan dirapikan):
______________________________________________________________________

Masalah yang ditemukan:
______________________________________________________________________
```

---

## 8. Kuesioner

Urutan pengisian: **§8.1 di awal sesi** (sebelum melihat aplikasi), lalu
**§8.2 → §8.3 → §8.4 di akhir sesi**, setelah semua tugas.

### 8.1 Pra-tes harapan (5 butir) — diisi SEBELUM melihat aplikasi

Skala 1–5: 1 = sangat tidak penting · 5 = sangat penting
(H4 memakai: 1 = sangat tidak bersedia · 5 = sangat bersedia)

```
H1  Menemukan rekan dengan gaya bermain yang cocok itu penting
    bagi saya.                                              1  2  3  4  5

H2  Bisa melihat rekam jejak perilaku calon rekan sebelum
    bergabung itu penting bagi saya.                        1  2  3  4  5

H3  Bisa menyaring calon rekan berdasarkan kriteria yang saya
    tentukan sendiri itu penting bagi saya.                 1  2  3  4  5

H4  Saya bersedia memberi rating untuk rekan setelah bermain. 1  2  3  4  5

H5  Mendapat notifikasi langsung saat ada ajakan bergabung
    itu penting bagi saya.                                  1  2  3  4  5
```

Kelimanya **cerminan langsung dari lima pertanyaan kuesioner awalmu**:

| Butir | Pertanyaan kuesioner awal |
|---|---|
| H1 | "Dari pilihan berikut, mana opsi yang paling penting ada dalam rekan tim anda?" |
| H2 | "Seberapa besar tingkat kepercayaan Anda terhadap pemain yang memiliki rekam jejak positif dari komunitas?" |
| H3 | "Seberapa penting bagi Anda untuk dapat menyaring calon rekan tim berdasarkan kriteria yang Anda tentukan?" |
| H4 | "Jika rekan tim bermain positif, seberapa bersedia Anda memberikan rating / ulasan setelah game?" |
| H5 | "Seberapa penting Anda akan fitur notifikasi real-time saat ada pemain lain yang mengajak bergabung ke dalam tim?" |

⚠️ **Kuesioner awalmu memakai skala 1–6, butir UAT memakai 1–5.** Jadi angkanya
**tidak boleh dikurangkan atau dibandingkan langsung**. Di BAB 4, sandingkan
keduanya sebagai narasi ("81,8% responden menilai penting · rerata UAT 4,4 dari
5"), jangan sebagai selisih. Yang diuji dengan paired t-test adalah **H vs F di
dalam sesi UAT**, dua-duanya 1–5 — itu sah.

### 8.2 SUS (10 butir) — **salin dari sumbernya**

SUS adalah instrumen **tervalidasi**. Nilainya ada pada kata-kata yang sudah
diuji; begitu diparafrase, validasinya tidak berlaku lagi dan penguji berhak
mempersoalkannya.

Proposalmu sudah menunjuk sumber yang benar: **versi bahasa Indonesia hasil
adaptasi lintas budaya Sharfina & Santoso (2016)**. Salin **persis** kesepuluh
butirnya dari paper itu ke kerangka di bawah. Jangan dari dokumen ini, jangan
dari terjemahan mesin, jangan dari ingatan.

```
Skala 1–5:  1 = sangat tidak setuju  ...  5 = sangat setuju

 1. [POSITIF] ..............................................  1  2  3  4  5
 2. [NEGATIF] ..............................................  1  2  3  4  5
 3. [POSITIF] ..............................................  1  2  3  4  5
 4. [NEGATIF] ..............................................  1  2  3  4  5
 5. [POSITIF] ..............................................  1  2  3  4  5
 6. [NEGATIF] ..............................................  1  2  3  4  5
 7. [POSITIF] ..............................................  1  2  3  4  5
 8. [NEGATIF] ..............................................  1  2  3  4  5
 9. [POSITIF] ..............................................  1  2  3  4  5
10. [NEGATIF] ..............................................  1  2  3  4  5
```

Yang harus kamu pastikan saat menyalin:

- **Butir ganjil bernada positif, butir genap bernada negatif.** Selang-seling
  ini disengaja, untuk menangkap jawaban asal-asalan. Kalau urutannya tertukar,
  skornya salah.
- Topiknya berurutan: keinginan memakai lagi · kerumitan · kemudahan ·
  kebutuhan bantuan teknis · keterpaduan fungsi · ketidakkonsistenan ·
  kecepatan dipelajari orang lain · kecanggungan · rasa percaya diri ·
  banyaknya yang harus dipelajari dulu.

**Penskoran:**

```
butir ganjil : nilai − 1
butir genap  : 5 − nilai
skor         = (jumlah seluruh kontribusi) × 2,5      → rentang 0–100
```

Target: rerata **≥ 68**, dilaporkan beserta **interval kepercayaan 95%**
memakai distribusi t — dan dengan n = 12 syarat minimal sembilan responden
(Clark et al., 2021) terpenuhi.

⚠️ **Skor SUS bukan persentase.** 68 bukan "68% puas", melainkan titik tengah
basis data ratusan produk. Jangan menulis tanda persen di BAB 4 — ini
kesalahan yang paling sering ditegur.

### 8.3 Kepuasan per fitur (5 butir) — milik kita sendiri

Skala 1–5: 1 = sangat tidak setuju · 5 = sangat setuju.
Dipasangkan satu lawan satu dengan §8.1.

```
F1  TemanGame membantu saya menemukan rekan dengan gaya
    bermain yang cocok.                                     1  2  3  4  5

F2  Saya bisa menilai perilaku calon rekan sebelum
    memutuskan bergabung.                                   1  2  3  4  5

F3  Menyaring lobi berdasarkan rank dan role terasa mudah.  1  2  3  4  5

F4  Memberi penilaian setelah bermain terasa wajar dan
    tidak merepotkan.                                       1  2  3  4  5

F5  Notifikasi saat ada lamaran atau undangan sampai
    tepat waktu dan jelas.                                  1  2  3  4  5
```

### 8.4 Eight Golden Rules (8 butir)

Satu butir per aturan Shneiderman. Skala 1–5, diuji terhadap netral 3.

```
G1  Tampilan dan istilah di seluruh halaman terasa
    konsisten.                            (Konsistensi)     1  2  3  4  5

G2  Aplikasi ini mudah dipakai baik oleh pemula maupun
    yang sudah terbiasa.            (Kegunaan universal)    1  2  3  4  5

G3  Setiap kali saya melakukan sesuatu, aplikasi memberi
    tahu hasilnya dengan jelas.      (Umpan balik)          1  2  3  4  5

G4  Setiap proses terasa jelas awal dan akhirnya.
                                      (Dialog yang tuntas)  1  2  3  4  5

G5  Aplikasi mencegah saya melakukan kesalahan, dan
    menjelaskan saat ada yang keliru. (Cegah kesalahan)     1  2  3  4  5

G6  Saya merasa aman mencoba-coba, karena mudah
    membatalkan atau kembali.        (Pembalikan mudah)     1  2  3  4  5

G7  Saya merasa yang mengendalikan aplikasi, bukan
    sebaliknya.                      (Kendali pengguna)     1  2  3  4  5

G8  Saya tidak perlu mengingat-ingat informasi dari
    halaman sebelumnya.              (Beban ingatan)        1  2  3  4  5
```

---

## 9. Precision@5

Paling akhir, setelah profil partisipan terisi lengkap — rumusnya tidak bisa
menghitung apa pun tanpa playstyle dan tag.

> "Terakhir. Ini lima lobi teratas yang direkomendasikan sistem untuk profil
> Anda. Untuk masing-masing tandai saja: **menurut Anda lobi ini cocok buat
> Anda, atau tidak?** Tidak ada benar-salah, murni pendapat Anda."

```
Lobi 1  [ ] cocok  [ ] tidak        Lobi 4  [ ] cocok  [ ] tidak
Lobi 2  [ ] cocok  [ ] tidak        Lobi 5  [ ] cocok  [ ] tidak
Lobi 3  [ ] cocok  [ ] tidak

Precision@5 = (jumlah "cocok") / 5 = ____
```

Target rerata seluruh partisipan **≥ 0,6**.

**Jangan tunjukkan skornya**, dan jangan jelaskan rumusnya sebelum mereka
menandai — itu mengarahkan jawaban.

---

## 10. Sesi kedua (3–7 hari kemudian, ±15 menit)

Hanya **T2 dan T3**, karena keduanya tidak butuh pertandingan bersama.

> "Terima kasih sudah datang lagi. Saya tidak akan menjelaskan apa pun —
> silakan kerjakan seperti yang Anda ingat."

Catat waktunya dengan format yang sama, lalu bandingkan dengan sesi pertama
memakai **paired t-test**. Itulah faktor *retention over time*.

**Jalankan `cleanup.sql` → `seed.sql` sebelum sesi ini**, supaya ada lobi
terbuka yang bisa dilamar lagi. Keduanya hanya menyentuh data `demo_*`; akun
partisipan tidak tersentuh.

---

## 11. Yang dihitung setelah semua sesi

| Ukuran | Perhitungan | Target |
|---|---|---|
| Task completion rate | tugas selesai **tanpa bantuan** ÷ total tugas | ≥ 80% |
| SUS | rerata + CI 95% (distribusi t) | ≥ 68 |
| Kepuasan per fitur (F1–F5) | one-sample t-test vs 3 | > 3, p < 0,05 |
| Eight Golden Rules (G1–G8) | one-sample t-test vs 3 | > 3, p < 0,05 |
| Harapan vs pemenuhan | paired t-test H*n* ↔ F*n* | — |
| Time to learn | waktu T1 tanpa bantuan | dilaporkan |
| Speed of performance | waktu tiap tugas | dilaporkan |
| Rate of errors | kesalahan per tugas | dilaporkan |
| Retention | paired t-test sesi 1 ↔ sesi 2 | tidak memburuk |
| Precision@5 | rerata | ≥ 0,6 |

Kalau datanya tidak berdistribusi normal, pakai **Wilcoxon signed-rank** —
proposalmu sudah menyebutnya sebagai alternatif.

**Dua kalimat yang wajib ada di BAB 4**, keduanya sudah dijanjikan proposal:

1. Karena 13 butir diuji tanpa koreksi perbandingan majemuk, hasil uji ini
   diperlakukan sebagai **analisis eksploratori**.
2. Dengan 12 partisipan, hasilnya **hanya berlaku bagi kelompok partisipan**
   dan tidak dimaksudkan untuk digeneralisasi ke seluruh populasi pemain.

Menulis keduanya lebih dulu jauh lebih baik daripada menunggu ditanya.
