import Link from "next/link";

import { DashboardNav } from "@/components/features/dashboard/dashboard-nav";

/**
 * Isi sidebar dasbor: logo dan navigasi. Server Component yang dipakai di aside
 * desktop dan dioper sebagai children ke DashboardDrawer di mobile.
 */
export function DashboardSidebar() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="self-start rounded-md px-3 text-lg font-bold text-foreground">
        Jasa<span className="text-primary">Kita</span>
      </Link>
      <DashboardNav />
    </div>
  );
}
