"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";
import { isActivePath } from "@/lib/utils/is-active-path";

import type { NavItem } from "./nav-config";

const orientationClasses = {
  horizontal: { list: "flex items-center gap-1", link: "px-3" },
  vertical: { list: "flex flex-col", link: "px-1" },
} as const;

export type NavLinksProps = {
  items: NavItem[];
  orientation?: keyof typeof orientationClasses;
  /** Dipanggil saat link diklik, mis. untuk menutup menu mobile. */
  onNavigate?: () => void;
};

/** Daftar link navigasi; link halaman aktif diberi `aria-current="page"`. */
export function NavLinks({ items, orientation = "horizontal", onNavigate }: NavLinksProps) {
  const pathname = usePathname();
  const classes = orientationClasses[orientation];

  return (
    <ul className={classes.list}>
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "inline-flex min-h-11 items-center rounded-md font-semibold text-foreground transition-colors hover:text-primary-hover",
                "aria-[current=page]:underline aria-[current=page]:decoration-primary aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8",
                classes.link,
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
