// Konten statis halaman home (JK-25). Belum ada API: kategori di bawah adalah
// daftar sementara dan perlu diselaraskan dengan seed kategori (JK-08).
// Sengaja tanpa angka statistik atau testimoni sampai ada data nyata.
import type { HomeIconName } from "./home-icons";

export type HomeCategory = { slug: string; name: string; description: string; icon: HomeIconName };
export type HomeFact = { value: string; label: string };
export type HomeStep = { title: string; description: string };
export type HomeValueProp = { icon: HomeIconName; title: string; description: string };
export type HomeFaq = { question: string; answer: string };

export const categories: HomeCategory[] = [
  {
    slug: "kebersihan-rumah",
    name: "Kebersihan Rumah",
    description: "Bersih-bersih rumah, kos, dan kantor.",
    icon: "sparkles",
  },
  { slug: "servis-ac", name: "Servis AC", description: "Cuci, isi freon, dan perbaikan AC.", icon: "snowflake" },
  {
    slug: "perbaikan-rumah",
    name: "Perbaikan Rumah",
    description: "Tukang bangunan, ledeng, listrik, dan cat.",
    icon: "wrench",
  },
  { slug: "elektronik", name: "Elektronik", description: "Servis kulkas, mesin cuci, TV, dan lainnya.", icon: "tv" },
  { slug: "pindahan", name: "Pindahan", description: "Angkut barang dan bantu pindahan.", icon: "truck" },
  { slug: "taman", name: "Taman", description: "Potong rumput dan perawatan tanaman.", icon: "leaf" },
];

// Fakta produk dari desain sistem (docs/kickoff.md), bukan angka pemasaran.
export const facts: HomeFact[] = [
  { value: "24 jam", label: "Batas provider menanggapi pesanan" },
  { value: "1 akun", label: "Untuk memesan dan menjadi provider" },
  { value: "4 langkah", label: "Dari cari jasa sampai beri ulasan" },
  { value: "Midtrans", label: "Payment gateway untuk pembayaran" },
];

export const steps: HomeStep[] = [
  { title: "Cari jasa", description: "Telusuri layanan berdasarkan kategori, kota, dan harga." },
  {
    title: "Pesan dan tunggu konfirmasi",
    description: "Pilih jadwal dan isi alamat. Provider akan menerima atau menolak pesanan Anda.",
  },
  {
    title: "Bayar dengan aman",
    description: "Setelah pesanan diterima, bayar lewat Midtrans. Status pembayaran dikonfirmasi otomatis.",
  },
  {
    title: "Selesai dan beri ulasan",
    description: "Setelah pekerjaan selesai, beri rating dan ulasan untuk membantu pengguna lain.",
  },
];

export const valueProps: HomeValueProp[] = [
  {
    icon: "shield",
    title: "Provider terverifikasi",
    description: "Setiap provider ditinjau admin sebelum layanannya tampil di JasaKita.",
  },
  {
    icon: "card",
    title: "Pembayaran aman",
    description: "Pembayaran diproses Midtrans, dan statusnya dikonfirmasi langsung oleh payment gateway.",
  },
  {
    icon: "star",
    title: "Ulasan dari pesanan nyata",
    description: "Ulasan hanya bisa diberikan setelah pesanan selesai, satu ulasan untuk setiap pesanan.",
  },
  {
    icon: "tag",
    title: "Harga jelas di depan",
    description: "Harga tetap atau per jam sudah tercantum sebelum Anda memesan.",
  },
];

export const faqs: HomeFaq[] = [
  {
    question: "Kapan saya membayar pesanan?",
    answer: "Setelah provider menerima pesanan Anda. Pesanan yang belum diterima tidak perlu dibayar.",
  },
  {
    question: "Bagaimana jika provider tidak merespons?",
    answer: "Pesanan yang tidak direspons provider dalam 24 jam otomatis kedaluwarsa.",
  },
  {
    question: "Apakah pesanan bisa dibatalkan?",
    answer:
      "Bisa, setelah pesanan diterima. Jika pesanan sudah dibayar, pengembalian dana diproses secara manual.",
  },
  {
    question: "Kapan saya bisa memberi ulasan?",
    answer: "Setelah pesanan dinyatakan selesai. Setiap pesanan bisa diberi satu ulasan.",
  },
  {
    question: "Bagaimana cara menjadi provider?",
    answer:
      "Aktifkan mode provider dari akun yang sama, lengkapi profil dan layanan Anda, lalu tunggu verifikasi admin.",
  },
];
