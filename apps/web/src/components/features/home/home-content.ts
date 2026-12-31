// Konten statis halaman home (JK-25). Belum ada API: kategori di bawah adalah
// daftar sementara dan perlu diselaraskan dengan seed kategori (JK-08).
// Sengaja tanpa angka statistik atau testimoni sampai ada data nyata.
import type { HouseSlug } from "@/components/features/street/house-illustrations";

import type { ValuePropArtName } from "./value-prop-art";

export type HomeCategory = { slug: HouseSlug; name: string };
export type HomeStep = { title: string; description: string };
export type HomeValueProp = { art: ValuePropArtName; title: string; description: string };
export type HomeFaq = { question: string; answer: string };

export const categories: HomeCategory[] = [
  { slug: "kebersihan-rumah", name: "Kebersihan Rumah" },
  { slug: "servis-ac", name: "Servis AC" },
  { slug: "perbaikan-rumah", name: "Perbaikan Rumah" },
  { slug: "elektronik", name: "Elektronik" },
  { slug: "pindahan", name: "Pindahan" },
  { slug: "taman", name: "Taman" },
];

// Alur pesanan mengikuti BE (JK-29): bayar dulu, baru provider menerima atau menolak.
export const steps: HomeStep[] = [
  { title: "Cari jasa", description: "Pilih berdasarkan kategori, kota, dan rating." },
  { title: "Pesan dan bayar", description: "Tentukan jadwal dan alamat, lalu bayar secara online." },
  {
    title: "Provider datang",
    description: "Provider menerima pesanan dan mengerjakannya. Statusnya bisa Anda pantau.",
  },
  {
    title: "Selesai, beri ulasan",
    description: "Setelah pesanan selesai, bintang dan cerita Anda membantu tetangga memilih.",
  },
];

export const valueProps: HomeValueProp[] = [
  {
    art: "seal",
    title: "Dicek dulu, baru boleh tampil",
    description: "Admin meninjau setiap provider sebelum layanannya muncul di JasaKita.",
  },
  {
    art: "tag",
    title: "Harga jelas di depan",
    description: "Harga tetap atau per jam sudah tertulis sebelum Anda memesan.",
  },
  {
    art: "stars",
    title: "Ulasan dari pesanan nyata",
    description: "Satu pesanan selesai, satu ulasan. Tidak bisa dititip.",
  },
  {
    art: "card",
    title: "Bayar aman lewat Midtrans",
    description: "Status pembayaran dikonfirmasi langsung oleh payment gateway.",
  },
];

export const faqs: HomeFaq[] = [
  {
    question: "Kapan saya membayar pesanan?",
    answer: "Setelah pesanan dibuat. Provider baru bisa menerima pesanan yang sudah dibayar.",
  },
  {
    question: "Bagaimana jika provider menolak?",
    answer: "Pesanan tidak dilanjutkan, dan pembayaran Anda dikembalikan secara manual.",
  },
  {
    question: "Kapan saya bisa memberi ulasan?",
    answer: "Setelah pesanan dinyatakan selesai. Setiap pesanan bisa diberi satu ulasan.",
  },
  {
    question: "Bagaimana cara menjadi provider?",
    answer:
      "Aktifkan mode provider dari akun yang sama, lengkapi profil Anda, tunggu verifikasi admin, lalu tambah layanan.",
  },
];
