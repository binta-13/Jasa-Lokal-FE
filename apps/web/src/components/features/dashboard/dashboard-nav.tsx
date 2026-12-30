"use client";

import { getDashboardNavGroups } from "@/components/layout/nav-config";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { useMyProvider } from "@/lib/api/provider";

/** `undefined` = masih dimuat. Dipakai sidebar, drawer, dan tab agar menunya selalu sejalan. */
export function useHasProviderProfile(): boolean | undefined {
  const provider = useMyProvider();
  // Bila gagal dimuat, tampilkan menu lengkap; halaman provider menangani errornya sendiri.
  if (provider.isError) return true;
  return provider.isPending ? undefined : provider.data !== null;
}

/** Menu lengkap dasbor sesuai profil provider user. */
export function DashboardNav() {
  return <SidebarNav groups={getDashboardNavGroups(useHasProviderProfile())} />;
}
