"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { buttonClassName } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

// Sama dengan breakpoint `md` Tailwind v4 (48rem). Token breakpoint tidak bisa
// dibaca andal dari JS, jadi nilainya diulang di sini.
const MD_MEDIA_QUERY = "(min-width: 48rem)";

/**
 * Drawer navigasi dasbor untuk mobile: tombol pemicu dan `<dialog>` native dengan
 * `showModal()` (focus trap, Esc, konten di belakang inert). Isi panel dioper
 * sebagai children dari Server Component. Drawer tertutup oleh Esc, tombol tutup,
 * klik backdrop, klik link, pindah halaman, dan saat layar melebar ke `md`.
 * Fokus kembali ke tombol pemicu saat ditutup.
 */
export function DashboardDrawer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Menyimpan pathname saat drawer dibuka: bila halaman berganti, drawer otomatis
  // dianggap tertutup tanpa perlu setState di effect.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pointerDownOnBackdropRef = useRef(false);

  const close = useCallback(() => setOpenedAt(null), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    if (!dialog.open) dialog.showModal();
    const trigger = triggerRef.current;

    return () => {
      if (dialog.open) dialog.close();
      // Tidak berefek bila tombol tersembunyi (layar sudah `md` ke atas).
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  // Saat layar melebar ke `md`, tombol pemicu tersembunyi dan sidebar desktop tampil.
  // Tutup drawer agar halaman tidak tertahan inert oleh dialog modal.
  useEffect(() => {
    if (!open || typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia(MD_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, [open, close]);

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpenedAt(pathname)}
        className={buttonClassName({ variant: "ghost", size: "sm", className: "-ml-3 min-h-11" })}
      >
        <span className="sr-only">Buka menu</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="size-5"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu dasbor"
        // Esc: cegah browser menutup sendiri agar state tetap dipegang React.
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        // Pengaman bila browser menutup dialog tanpa event cancel.
        onClose={() => {
          if (open) close();
        }}
        // Dialog memenuhi layar; klik yang targetnya dialog itu sendiri berarti di luar panel.
        // pointerdown juga dicek agar drag-select dari dalam panel tidak menutup drawer.
        onPointerDown={(event) => {
          pointerDownOnBackdropRef.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          const isBackdropClick = pointerDownOnBackdropRef.current && event.target === event.currentTarget;
          pointerDownOnBackdropRef.current = false;
          // Klik link juga menutup, termasuk link ke halaman yang sedang dibuka
          // (pathname tidak berubah, jadi tidak tertutup otomatis).
          const isLinkClick = event.target instanceof Element && event.target.closest("a[href]") !== null;
          if (isBackdropClick || isLinkClick) close();
        }}
        className={cn(
          "group fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0",
          "backdrop:bg-foreground/50 backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
          "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
          "transition-[display,overlay] transition-discrete duration-200",
          "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
        )}
      >
        <div
          className={cn(
            "flex h-full w-72 max-w-full flex-col gap-4 overflow-y-auto bg-background p-4 text-foreground shadow-lg",
            "-translate-x-full group-open:translate-x-0 starting:group-open:-translate-x-full",
            "transition-transform duration-200 motion-reduce:transition-none",
          )}
        >
          <div className="flex justify-end">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={close}
              className={buttonClassName({ variant: "ghost", size: "sm" })}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="size-4"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </div>
  );
}
