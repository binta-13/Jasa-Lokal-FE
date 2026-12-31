// Konten statis halaman /jadi-provider (JK-55). Urutannya mengikuti BE: kategori dan jam buka bisa
// diatur begitu profil ada, sedangkan layanan baru bisa ditambah setelah provider VERIFIED.
import type { HomeFaq, HomeStep } from "@/components/features/home/home-content";

export const providerSteps: HomeStep[] = [
  { title: "Buat akun", description: "Daftar akun baru, atau masuk dengan akun yang sudah Anda pakai memesan." },
  { title: "Isi profil lapak", description: "Tulis nama tampilan, kota, dan cerita singkat tentang jasa Anda." },
  {
    title: "Tunggu verifikasi admin",
    description: "Sambil menunggu, atur kategori dan jam buka lapak Anda.",
  },
  {
    title: "Tambah layanan, terima pesanan",
    description: "Setelah terverifikasi, pasang layanan beserta harganya, lalu kelola pesanan yang masuk.",
  },
];

export const providerFaqs: HomeFaq[] = [
  {
    question: "Apakah perlu akun terpisah?",
    answer:
      "Tidak. Akun yang sama bisa memesan jasa dan menerima pesanan. Hanya layanan Anda sendiri yang tidak bisa Anda pesan.",
  },
  {
    question: "Kenapa harus diverifikasi?",
    answer: "Agar customer hanya menemukan provider yang sudah ditinjau admin.",
  },
  {
    question: "Apa yang terjadi sebelum diverifikasi?",
    answer:
      "Profil Anda belum tampil di pencarian dan layanan belum bisa ditambah. Profil, kategori, dan jam buka sudah bisa Anda atur.",
  },
  {
    question: "Di mana saya melihat status verifikasi?",
    answer: "Di halaman Ringkasan dan Profil Provider setelah Anda masuk.",
  },
];
