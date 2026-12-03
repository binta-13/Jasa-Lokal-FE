"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";
import { isActivePath } from "@/lib/utils/is-active-path";

import type { NavItem } from "./nav-config";

const orientationClasses = {
  horizontal: { list: "flex items-center gap-1", link: "px-3 py-2" },
  vertical: { list: "flex flex-col gap-1", link: "block px-3 py-2.5" },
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
                "rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                "aria-[current=page]:text-foreground aria-[current=page]:font-semibold",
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
