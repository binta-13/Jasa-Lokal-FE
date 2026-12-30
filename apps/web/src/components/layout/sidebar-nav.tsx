"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

import { cn } from "@/lib/utils/cn";
import { isActivePath } from "@/lib/utils/is-active-path";

import { dashboardNavGroups, type NavGroup } from "./nav-config";
import { NavIcon } from "./nav-icon";

/**
 * Navigasi sidebar dasbor. Dirender dua kali (aside desktop dan drawer mobile),
 * jadi ID label grup dibuat lewat useId agar aria-labelledby tidak bentrok.
 */
export function SidebarNav({ groups = dashboardNavGroups }: { groups?: NavGroup[] }) {
  return (
    <nav aria-label="Dasbor" className="flex flex-col">
      {groups.map((group) => (
        <SidebarNavGroup key={group.label} group={group} />
      ))}
    </nav>
  );
}

function SidebarNavGroup({ group }: { group: NavGroup }) {
  const pathname = usePathname();
  const labelId = useId();

  return (
    <div className="not-first:mt-7 not-first:border-t not-first:pt-3">
      {/* Bukan heading: sidebar mendahului h1 halaman di urutan DOM. */}
      <p id={labelId} className="sr-only">
        {group.label}
      </p>
      <ul aria-labelledby={labelId} className="flex flex-col gap-1.5">
        {group.items.map((item) => {
          const active = isActivePath(pathname, item.href, { exact: item.exact });
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-2xl px-4 transition-colors",
                  item.icon ? "font-bold" : "font-semibold",
                  active
                    ? "bg-secondary text-secondary-foreground"
                    : "text-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {item.icon && <NavIcon name={item.icon} />}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
