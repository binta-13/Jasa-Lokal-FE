import { DashboardDrawer } from "./dashboard-drawer";
import { DashboardSidebar } from "./dashboard-sidebar";

/**
 * Header dasbor: tanpa judul (tiap halaman merender h1 sendiri di <main>).
 * Mobile: tombol pembuka drawer. Avatar masih placeholder karena belum ada auth.
 */
export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <DashboardDrawer>
          <DashboardSidebar />
        </DashboardDrawer>
        <span
          aria-hidden="true"
          className="ml-auto flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        </span>
      </div>
    </header>
  );
}
