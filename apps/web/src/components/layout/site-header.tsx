import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

import { MobileNav } from "./mobile-nav";
import { authNavItems, publicNavItems } from "./nav-config";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-sky text-sky-foreground">
      <div className="relative mx-auto flex h-17 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:h-20">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md text-2xl font-extrabold tracking-tight">
          Jasa<span className="text-primary-hover">Kita</span>
        </Link>

        <nav aria-label="Utama" className="hidden md:block">
          <NavLinks items={publicNavItems} />
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <Link
            href={authNavItems.login.href}
            className="inline-flex min-h-11 items-center rounded-md px-3 font-bold transition-colors hover:text-primary-hover"
          >
            {authNavItems.login.label}
          </Link>
          {/* Dibungkus: `hidden` bentrok dengan `inline-flex` milik tombol. Di HP ada di dalam menu. */}
          <div className="hidden md:block">
            <Link
              href={authNavItems.register.href}
              className={buttonClassName({ variant: "secondary", size: "lg", shape: "pill" })}
            >
              {authNavItems.register.label}
            </Link>
          </div>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
