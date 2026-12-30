import { UserMenu } from "@/components/features/dashboard/user-menu";

import { DashboardDrawer } from "./dashboard-drawer";
import { DashboardLogo, DashboardSidebar } from "./dashboard-sidebar";
import { DashboardTabs } from "./dashboard-tabs";

/**
 * Header dasbor di HP: tombol drawer, logo, Keluar, lalu tab. Di desktop semuanya ada di sidebar.
 * -top-16 menggulirkan baris pertama (h-16) keluar layar sehingga hanya tab yang menempel.
 */
export function DashboardHeader() {
  return (
    <header className="sticky -top-16 z-40 border-b bg-background md:hidden">
      <div className="flex h-16 items-center gap-1 px-4">
        <DashboardDrawer>
          <DashboardSidebar />
        </DashboardDrawer>
        <DashboardLogo />
        <UserMenu />
      </div>
      <DashboardTabs />
    </header>
  );
}
