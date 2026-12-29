"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { buttonClassName } from "@/components/ui/button";

import { authNavItems, publicNavItems } from "./nav-config";
import { NavLinks } from "./nav-links";

/**
 * Menu navigasi mobile dengan pola disclosure (bukan modal): tombol ber-aria-expanded
 * membuka panel tepat di bawah header. Esc menutup dan mengembalikan fokus ke tombol;
 * klik di luar, klik link, atau pindah halaman juga menutup panel.
 */
export function MobileNav() {
  const pathname = usePathname();
  // Menyimpan pathname saat menu dibuka: bila halaman berganti, menu otomatis
  // dianggap tertutup tanpa perlu setState di effect.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpenedAt(null), []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) close();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, close]);

  return (
    <div ref={containerRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenedAt(open ? null : pathname)}
        className="grid size-11.5 cursor-pointer place-items-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-secondary/80"
      >
        <span className="sr-only">Menu</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="size-5.5"
        >
          {open ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 8h16M4 16h16" />}
        </svg>
      </button>

      <div id={panelId} hidden={!open} className="absolute inset-x-0 top-full border-b bg-background shadow-md">
        <nav aria-label="Utama" className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <NavLinks items={publicNavItems} orientation="vertical" onNavigate={close} />
          <div className="mt-4 flex flex-col gap-2 border-t pt-4">
            <Link
              href={authNavItems.login.href}
              onClick={close}
              className={buttonClassName({ variant: "outline", size: "lg", shape: "pill" })}
            >
              {authNavItems.login.label}
            </Link>
            <Link
              href={authNavItems.register.href}
              onClick={close}
              className={buttonClassName({ variant: "secondary", size: "lg", shape: "pill" })}
            >
              {authNavItems.register.label}
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
