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

const customerNavGroup: NavGroup = {
  label: "Customer",
  items: [
    { label: "Ringkasan", href: "/dashboard", exact: true },
    { label: "Pesanan Saya", href: "/dashboard/pesanan" },
  ],
};

const providerNavGroup: NavGroup = {
  label: "Provider",
  items: [
    { label: "Layanan Saya", href: "/dashboard/layanan" },
    { label: "Pesanan Masuk", href: "/dashboard/pesanan-masuk" },
    { label: "Profil Provider", href: "/dashboard/profil" },
  ],
};

const becomeProviderNavGroup: NavGroup = {
  label: "Provider",
  items: [{ label: "Jadi Provider", href: "/dashboard/profil" }],
};

// Semua grup; dipakai sebagai default dan di test.
export const dashboardNavGroups: NavGroup[] = [customerNavGroup, providerNavGroup];

/**
 * Menu sesuai profil provider. Role di BE tetap USER setelah daftar provider, jadi penanda
 * yang dipakai adalah ada tidaknya profil (GET /provider/me). `undefined` = masih dimuat.
 */
export function getDashboardNavGroups(hasProviderProfile: boolean | undefined): NavGroup[] {
  if (hasProviderProfile === undefined) return [customerNavGroup];
  return [customerNavGroup, hasProviderProfile ? providerNavGroup : becomeProviderNavGroup];
}
