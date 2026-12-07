import type { Dictionary } from "./en";

/**
 * Terjemahan bahasa Indonesia.
 *
 * Anotasi `: Dictionary` di bawah bukan hiasan — itu yang membuat TypeScript
 * **menolak kompilasi** kalau ada kunci yang tertinggal, salah eja, atau
 * fungsi interpolasinya berbeda argumen dari versi Inggrisnya. Jangan diganti
 * jadi `any` atau dilepas; justru itu satu-satunya hal yang mencegah
 * antarmuka separuh berbahasa Inggris.
 *
 * Catatan gaya:
 * - Pakai **"Anda"**, bukan "kamu" — ini antarmuka produk, bukan percakapan.
 * - Istilah gim yang sudah lazim dipakai pemain Indonesia **dibiarkan**:
 *   lobi, rank, role, chat, playstyle. Menerjemahkannya jadi "peringkat" atau
 *   "gaya bermain" di tombol justru membuat pemain bingung.
 * - Nama gim, nama rank, dan nama role tidak pernah diterjemahkan.
 */
export const id: Dictionary = {
  common: {
    save: "Simpan",
    cancel: "Batal",
    back: "Kembali",
    close: "Tutup",
    tryAgain: "Coba lagi",
    loading: "Memuat…",
    search: "Cari",
    language: "Bahasa",
  },

  nav: {
    logIn: "Masuk",
    signUp: "Daftar",
    openMenu: "Buka menu",
    closeMenu: "Tutup menu",
    notifications: "Notifikasi",
    notificationsUnread: "Notifikasi, {count} belum dibaca",
    messages: "Pesan",
    messagesUnread: "Pesan, {count} belum dibaca",
    lobby: "Lobi",
    yourLobby: "Lobi Anda: {name}",
  },

  userMenu: {
    myProfile: "Profil Saya",
    social: "Sosial",
    settings: "Pengaturan",
    support: "Bantuan",
    adminConsole: "Konsol Admin",
    terms: "Syarat dan Ketentuan",
    privacy: "Kebijakan Privasi",
    installApp: "Pasang aplikasi",
    logOut: "Keluar",
  },

  auth: {
    email: "Email",
    emailPlaceholder: "anda@contoh.com",
    password: "Kata sandi",
    passwordPlaceholder: "Masukkan kata sandi Anda",
    username: "Username",
    usernamePlaceholder: "mis. Yonziii",
    showPassword: "Tampilkan kata sandi",
    hidePassword: "Sembunyikan kata sandi",
    orLogIn: "atau masuk dengan email",
    orSignUp: "atau daftar dengan email",

    login: {
      title: "Masuk ke akun",
      subtitle: "Masukkan data Anda untuk kembali ke tim Anda.",
      submit: "Masuk",
      submitting: "Memproses…",
      keepLoggedIn: "Biarkan saya tetap masuk",
      forgotPassword: "Lupa kata sandi?",
      noAccount: "Belum punya akun?",
      wrongCredentials: "Email atau kata sandi salah.",
      missingEmail: "Masukkan alamat email Anda.",
      missingPassword: "Masukkan kata sandi Anda.",
    },

    signup: {
      title: "Buat akun",
      subtitle: "Masukkan data Anda untuk membuat akun.",
      submit: "Buat akun",
      submitting: "Membuat akun…",
      passwordLabel: "Buat kata sandi",
      haveAccount: "Sudah punya akun?",
      usernameTaken: "Username itu sudah dipakai.",
      failed: "Akun tidak bisa dibuat. Coba lagi.",
      acceptTerms: "Setujui ketentuannya untuk melanjutkan.",
      passwordTooShort: "Gunakan minimal {min} karakter.",
    },

    forgot: {
      title: "Lupa kata sandi?",
      subtitle:
        "Masukkan email Anda dan kami kirimkan tautan untuk memilih kata sandi baru.",
      emailHint: "Masukkan alamat email yang Anda pakai saat mendaftar.",
      submit: "Kirim tautan",
      submitting: "Mengirim…",
      linkOnce: "tautannya hanya bisa dipakai sekali.",
      backToLogin: "Kembali ke halaman masuk",
      remembered: "Sudah ingat?",
      tooManyRequests: "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi.",
    },

    reset: {
      title: "Pilih kata sandi baru",
      subtitle: "Pilih yang tidak Anda pakai di tempat lain.",
      checking: "Memeriksa tautan Anda…",
      newPassword: "Kata sandi baru",
      repeat: "Ulangi",
      submit: "Simpan kata sandi baru",
      submitting: "Menyimpan…",
      changed: "Kata sandi diganti",
      loggedInNow: "Anda sudah masuk dengan kata sandi itu.",
      expired: "Tautan ini kedaluwarsa atau sudah pernah dipakai. Minta yang baru.",
      sendNewLink: "Kirim tautan baru",
      mismatch: "Keduanya tidak sama.",
    },

    oauth: {
      redirecting: "Mengalihkan…",
      unavailable: "Masuk dengan {provider} belum tersedia. Gunakan email dulu.",
      incompleteLink: "Tautan masuk itu tidak lengkap. Coba lagi.",
      couldNotFinish: "Proses masuk tidak bisa diselesaikan. Coba lagi.",
    },

    panel: {
      loginHeading: "Tim Anda sudah menunggu",
      loginDescription: "Lanjutkan dari tempat Anda berhenti.",
      openLobbiesTitle: "Lobi terbuka",
      openLobbiesCaption: "Disaring sesuai rank Anda",
      reputationTitle: "Reputasi Anda",
      reputationCaption: "Dinilai rekan setim",
      invitesTitle: "Undangan tertunda",
      invitesCaption: "Jawab sekali ketuk",

      signupHeading: "Mulai bersama kami",
      signupDescription: "Tiga langkah singkat dan Anda sudah masuk lobi.",
      createAccountTitle: "Buat akun Anda",
      createAccountCaption: "Sekitar satu menit",
      addGamesTitle: "Tambahkan gim dan rank Anda",
      addGamesCaption: "Menentukan kecocokan Anda",
      joinTeamTitle: "Gabung tim pertama Anda",
      joinTeamCaption: "Jelajahi lobi terbuka",
    },
  },

  footer: {
    tagline:
      "Temukan rekan bermain yang gaya mainnya cocok dengan Anda, dan lihat rekam jejak perilakunya sebelum bergabung.",
    games: "Gim",
    company: "Perusahaan",
    socials: "Media Sosial",
    aboutUs: "Tentang Kami",
    tournaments: "Turnamen",
    community: "Komunitas",
    support: "Bantuan",
    privacyPolicy: "Kebijakan Privasi",
    termsOfService: "Ketentuan Layanan",
    cookiePolicy: "Kebijakan Cookie",
    rights: "© {year} TemanGame. Seluruh hak cipta dilindungi.",
    riotDisclaimer:
      "TemanGame tidak didukung oleh Riot Games dan tidak mencerminkan pandangan atau pendapat Riot Games maupun pihak mana pun yang secara resmi terlibat dalam memproduksi atau mengelola properti Riot Games. Riot Games dan seluruh properti terkaitnya merupakan merek dagang atau merek dagang terdaftar milik Riot Games, Inc.",
    independenceDisclaimer:
      "TemanGame adalah proyek mandiri mahasiswa dan juga tidak berafiliasi dengan Valve, Moonton, Krafton, maupun Garena. Nama gim dan karya seni mereka adalah milik pemiliknya masing-masing.",
  },

  language: {
    label: "Bahasa",
    pick: "Pilih bahasa",
    description: "Mengubah bahasa seluruh aplikasi di perangkat ini.",
  },
};
