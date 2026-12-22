import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

import { MobileNav } from "./mobile-nav";
import { authNavItems, publicNavItems } from "./nav-config";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md text-lg font-bold text-foreground">
          Jasa<span className="text-primary">Kita</span>
        </Link>

        <nav aria-label="Utama" className="hidden md:block">
          <NavLinks items={publicNavItems} />
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href={authNavItems.login.href} className={buttonClassName({ variant: "ghost" })}>
            {authNavItems.login.label}
          </Link>
          <Link href={authNavItems.register.href} className={buttonClassName()}>
            {authNavItems.register.label}
          </Link>
        </div>

        <MobileNav />
      </div>
    </header>
  );
}
