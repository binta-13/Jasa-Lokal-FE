// Data navigasi statis. Rute yang halamannya belum dibuat akan 404 sampai tiketnya dikerjakan.

export type NavIconName = "home" | "orders" | "services" | "stall";

export type NavItem = {
  label: string;
  href: string;
  /** Aktif hanya bila pathname sama persis (tidak untuk sub-path). */
  exact?: boolean;
  icon?: NavIconName;
  /** Label di tab HP. Item tanpa `tab` hanya ada di sidebar dan drawer. */
  tab?: string;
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

const overviewItem: NavItem = { label: "Ringkasan", href: "/dashboard", exact: true, icon: "home", tab: "Ringkasan" };
const myOrdersItem: NavItem = { label: "Pesanan Saya", href: "/dashboard/pesanan" };

const customerNavGroup: NavGroup = {
  label: "Customer",
  items: [overviewItem, { ...myOrdersItem, icon: "orders", tab: "Pesanan Saya" }],
};

const becomeProviderNavGroup: NavGroup = {
  label: "Provider",
  items: [{ label: "Jadi Provider", href: "/dashboard/profil", icon: "stall", tab: "Jadi Provider" }],
};

const providerNavGroup: NavGroup = {
  label: "Provider",
  items: [
    overviewItem,
    { label: "Pesanan Masuk", href: "/dashboard/pesanan-masuk", icon: "orders", tab: "Pesanan" },
    { label: "Layanan Saya", href: "/dashboard/layanan", icon: "services", tab: "Layanan" },
    { label: "Profil Provider", href: "/dashboard/profil", icon: "stall", tab: "Profil" },
  ],
};

// Menu provider; dipakai sebagai default dan di test.
export const dashboardNavGroups: NavGroup[] = [providerNavGroup, { label: "Customer", items: [myOrdersItem] }];

/**
 * Menu sesuai profil provider. Role di BE tetap USER setelah daftar provider, jadi penanda
 * yang dipakai adalah ada tidaknya profil (GET /provider/me). `undefined` = masih dimuat.
 */
export function getDashboardNavGroups(hasProviderProfile: boolean | undefined): NavGroup[] {
  if (hasProviderProfile === undefined) return [customerNavGroup];
  return hasProviderProfile ? dashboardNavGroups : [customerNavGroup, becomeProviderNavGroup];
}
