// Data navigasi statis. Rute yang halamannya belum dibuat akan 404 sampai tiketnya dikerjakan.

export type NavItem = {
  label: string;
  href: string;
  /** Aktif hanya bila pathname sama persis (tidak untuk sub-path). */
  exact?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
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

// Item statis untuk sidebar dasbor. Belum ada logika peran: kedua grup selalu tampil.
export const dashboardNavGroups: NavGroup[] = [
  {
    label: "Customer",
    items: [
      { label: "Ringkasan", href: "/dashboard", exact: true },
      { label: "Pesanan Saya", href: "/dashboard/pesanan" },
    ],
  },
  {
    label: "Provider",
    items: [
      { label: "Layanan Saya", href: "/dashboard/layanan" },
      { label: "Pesanan Masuk", href: "/dashboard/pesanan-masuk" },
      { label: "Profil Provider", href: "/dashboard/profil" },
    ],
  },
];
