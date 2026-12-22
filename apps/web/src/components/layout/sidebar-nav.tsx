"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

import { cn } from "@/lib/utils/cn";
import { isActivePath } from "@/lib/utils/is-active-path";

import { dashboardNavGroups, type NavGroup } from "./nav-config";

/**
 * Navigasi sidebar dasbor. Dirender dua kali (aside desktop dan drawer mobile),
 * jadi ID label grup dibuat lewat useId agar aria-labelledby tidak bentrok.
 */
export function SidebarNav({ groups = dashboardNavGroups }: { groups?: NavGroup[] }) {
  return (
    <nav aria-label="Dasbor" className="flex flex-col gap-6">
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
    <div>
      {/* Bukan heading: sidebar mendahului h1 halaman di urutan DOM. */}
      <p id={labelId} className="px-3 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {group.label}
      </p>
      <ul aria-labelledby={labelId} className="flex flex-col gap-1">
        {group.items.map((item) => {
          const active = isActivePath(pathname, item.href, { exact: item.exact });
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  "aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-accent-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
