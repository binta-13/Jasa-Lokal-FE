"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useHasProviderProfile } from "@/components/features/dashboard/dashboard-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { isActivePath } from "@/lib/utils/is-active-path";

import { getDashboardNavGroups } from "./nav-config";
import { NavIcon } from "./nav-icon";

/** Tab HP ke halaman yang paling sering dibuka. Menu lengkap ada di DashboardDrawer. */
export function DashboardTabs() {
  const pathname = usePathname();
  const hasProfile = useHasProviderProfile();

  // Isi tab berbeda untuk customer dan provider. Selama belum pasti hanya tempatnya yang disediakan,
  // agar tab tidak berganti saat hendak ditekan.
  if (hasProfile === undefined) {
    return (
      <div aria-hidden="true" className="flex h-16 items-center gap-4 px-4">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-9 flex-1" />
        ))}
      </div>
    );
  }

  const tabs = getDashboardNavGroups(hasProfile).flatMap((group) => group.items.filter((item) => item.tab));

  return (
    <nav aria-label="Tab dasbor">
      <ul className="flex px-2">
        {tabs.map((item) => {
          const active = isActivePath(pathname, item.href, { exact: item.exact });
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-label={item.tab === item.label ? undefined : item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-0.5 border-b-4 text-center text-[0.8125rem] leading-tight text-foreground",
                  "focus-visible:-outline-offset-2",
                  active ? "border-primary font-extrabold" : "border-transparent font-semibold",
                )}
              >
                {item.icon && <NavIcon name={item.icon} />}
                {item.tab}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
