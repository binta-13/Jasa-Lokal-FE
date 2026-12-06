// Data navigasi statis. Rute yang halamannya belum dibuat akan 404 sampai tiketnya dikerjakan.

export type NavItem = {
  label: string;
  href: string;
};

export const publicNavItems: NavItem[] = [
  { label: "Beranda", href: "/" },
  { label: "Cari Jasa", href: "/cari" },
  { label: "Jadi Provider", href: "/jadi-provider" },
];

export const authNavItems = {
  login: { label: "Masuk", href: "/login" },
  register: { label: "Daftar", href: "/register" },
} satisfies Record<string, NavItem>;

export const footerNavItems: NavItem[] = [
  { label: "Tentang", href: "/tentang" },
  { label: "Bantuan", href: "/bantuan" },
  { label: "Syarat & Ketentuan", href: "/syarat" },
  { label: "Kebijakan Privasi", href: "/privasi" },
];
