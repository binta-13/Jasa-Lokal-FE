import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SessionGate } from "@/components/features/dashboard/session-gate";
import { UserMenu } from "@/components/features/dashboard/user-menu";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { SkipLink } from "@/components/layout/skip-link";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <SkipLink />
      {/* Sidebar desktop; di HP menunya tampil di DashboardDrawer dan tab. */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto border-r bg-background px-3.5 py-5 md:block">
        <DashboardSidebar />
        <div className="mt-3 border-t pt-4">
          <UserMenu placement="sidebar" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader />
        {/* tabIndex -1 agar skip link memindahkan fokus ke konten. */}
        <main id="konten" tabIndex={-1} className="flex-1 px-4 pt-5 pb-12 focus:outline-hidden md:px-10 md:pt-9">
          <SessionGate>{children}</SessionGate>
        </main>
      </div>
    </div>
  );
}
