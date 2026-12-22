import { UserMenu } from "@/components/features/dashboard/user-menu";

import { DashboardDrawer } from "./dashboard-drawer";
import { DashboardSidebar } from "./dashboard-sidebar";

/**
 * Header dasbor: tanpa judul (tiap halaman merender h1 sendiri di <main>).
 * Mobile: tombol pembuka drawer. Kanan: nama user dari sesi dan tombol Keluar.
 */
export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <DashboardDrawer>
          <DashboardSidebar />
        </DashboardDrawer>
        <UserMenu />
      </div>
    </header>
  );
}
