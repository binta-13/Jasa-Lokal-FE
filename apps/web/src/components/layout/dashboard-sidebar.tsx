import Link from "next/link";

import { DashboardNav } from "@/components/features/dashboard/dashboard-nav";

export function DashboardLogo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center rounded-md text-2xl font-extrabold tracking-tight text-foreground"
    >
      Jasa<span className="text-primary">Kita</span>
    </Link>
  );
}

/**
 * Logo dan menu lengkap. Server Component yang dipakai di aside desktop dan dioper sebagai
 * children ke DashboardDrawer di HP. Tombol Keluar sengaja tidak di sini: bila logout gagal,
 * toast-nya tertutup drawer yang modal.
 */
export function DashboardSidebar() {
  return (
    <div className="flex flex-col gap-5">
      <div className="px-2.5">
        <DashboardLogo />
      </div>
      <DashboardNav />
    </div>
  );
}
