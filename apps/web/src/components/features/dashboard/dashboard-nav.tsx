"use client";

import { getDashboardNavGroups } from "@/components/layout/nav-config";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { useMyProvider } from "@/lib/api/provider";

/** Sidebar dasbor dengan grup Provider sesuai profil provider user. */
export function DashboardNav() {
  const provider = useMyProvider();
  // Bila gagal dimuat, tampilkan menu lengkap; halaman provider menangani errornya sendiri.
  const hasProfile = provider.isError ? true : provider.isPending ? undefined : provider.data !== null;
  return <SidebarNav groups={getDashboardNavGroups(hasProfile)} />;
}
