// Konten statis /tentang dan /bantuan (JK-57a). Setiap jawaban mengikuti perilaku BE dan aplikasi saat ini.
// Teks yang bergantung pada pembayaran ditandai "ubah saat JK-35 selesai". Kontak resmi menunggu TL, jadi belum ditulis.
import { providerFaqs } from "@/components/features/become-provider/become-provider-content";
import type { HomeFaq, HomeStep } from "@/components/features/home/home-content";

export const audiences = [
  {
    title: "Butuh jasa",
    description:
      "Cari provider menurut kata kunci, kategori, dan kota. Harga dan ulasannya bisa Anda lihat sebelum memesan.",
  },
  {
    title: "Punya keahlian",
    description: "Buka lapak dari akun yang sama, lalu tawarkan layanan Anda setelah profil diverifikasi admin.",
  },
];

// ubah saat JK-35 selesai
export const paymentNotice = "Pembayaran online belum tersedia, jadi pesanan baru belum bisa diproses provider.";

// Bukan langkah beranda: di sana tertulis "bayar secara online", yang belum tersedia.
// ubah saat JK-35 selesai: langkah membayar belum disebut.
export const aboutSteps: HomeStep[] = [
  { title: "Cari provider", description: "Bandingkan layanan, harga, dan ulasan di profilnya." },
  { title: "Buat pesanan", description: "Tentukan jadwal dan alamat. Anda perlu masuk ke akun dulu." },
  {
    title: "Provider mengerjakan",
    description: "Provider menerima pesanan yang sudah dibayar. Statusnya bisa Anda pantau.",
  },
  { title: "Beri ulasan", description: "Setelah pesanan selesai, ceritakan hasilnya di profil provider." },
];

export const helpGroups: { id: string; title: string; items: HomeFaq[] }[] = [
  {
    id: "akun",
    title: "Akun",
    items: [
      {
        question: "Apakah harus punya akun?",
        answer: "Mencari provider dan melihat layanan tidak perlu akun. Untuk memesan, Anda perlu masuk.",
      },
      {
        question: "Apa yang dibutuhkan untuk mendaftar?",
        answer:
          "Nama, email, nomor HP, dan kata sandi minimal 8 karakter. Satu email hanya bisa dipakai untuk satu akun.",
      },
      {
        question: "Bagaimana jika lupa kata sandi?",
        answer:
          "Kata sandi belum bisa diatur ulang di JasaKita. Sebaiknya simpan di pengelola kata sandi browser Anda.",
      },
      {
        question: "Bisakah mengubah data akun atau menghapus akun?",
        answer: "Belum bisa. Yang bisa diubah hanya profil provider, bila Anda punya.",
      },
    ],
  },
  {
    id: "memesan",
    title: "Memesan",
    items: [
      {
        question: "Bagaimana cara memesan?",
        answer:
          "Pilih layanan di profil provider, isi jadwal dan alamat, lalu kirim. Catatan untuk provider boleh dikosongkan.",
      },
      {
        question: "Di mana saya melihat status pesanan?",
        answer: "Di Pesanan Saya setelah Anda masuk. Buka detailnya untuk melihat tahap pesanan.",
      },
      {
        question: "Bisakah mengubah jadwal atau alamat?",
        answer: "Belum bisa. Batalkan pesanan itu, lalu buat pesanan baru.",
      },
    ],
  },
  {
    id: "pembayaran",
    title: "Pembayaran dan pembatalan",
    items: [
      // ubah saat JK-35 selesai
      {
        question: "Bagaimana cara membayar?",
        answer:
          "Pembayaran online belum tersedia. Pesanan baru akan tetap berstatus “Menunggu pembayaran”, dan provider baru bisa menerimanya setelah dibayar.",
      },
      {
        question: "Sampai kapan pesanan bisa dibatalkan?",
        answer: "Selama pesanan belum selesai, lewat Pesanan Saya. Pembatalan tidak bisa diurungkan.",
      },
      // ubah saat JK-35 selesai
      {
        question: "Apakah provider bisa menolak atau membatalkan?",
        answer:
          "Bisa. Provider dapat menolak pesanan yang sudah dibayar, atau membatalkan pesanan yang sudah diterima selama belum selesai.",
      },
      // ubah saat JK-35 selesai
      {
        question: "Bagaimana jika pesanan yang sudah dibayar batal?",
        answer: "Pembayaran dikembalikan secara manual, tidak otomatis. Ini juga berlaku bila provider menolak.",
      },
    ],
  },
  {
    id: "ulasan",
    title: "Ulasan",
    items: [
      {
        question: "Kapan saya bisa memberi ulasan?",
        answer: "Setelah provider menandai pesanan selesai. Setiap pesanan bisa diberi satu ulasan.",
      },
      {
        question: "Apa saja isi ulasan?",
        answer: "Rating 1 sampai 5 bintang. Komentar boleh dikosongkan.",
      },
      {
        question: "Siapa yang bisa melihat ulasan saya?",
        answer:
          "Semua orang, karena ulasan tampil di profil provider. Ulasan belum bisa diubah atau dihapus, jadi periksa dulu sebelum mengirim.",
      },
    ],
  },
  {
    id: "provider",
    title: "Untuk provider",
    items: [
      ...providerFaqs,
      {
        question: "Bisakah menyembunyikan layanan untuk sementara?",
        answer:
          "Bisa. Nonaktifkan di Layanan Saya, lalu aktifkan lagi kapan saja. Pesanan yang sudah ada tidak ikut dibatalkan.",
      },
    ],
  },
];
