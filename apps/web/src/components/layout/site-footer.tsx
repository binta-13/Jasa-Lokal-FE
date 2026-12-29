import Link from "next/link";

import { footerNavItems } from "./nav-config";

export function SiteFooter() {
  // Halaman publik dirender statis: tahun terkunci saat build.
  const year = new Date().getFullYear();

  return (
    <footer className="bg-night-deep text-night-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <p className="text-xl font-extrabold tracking-tight text-night-foreground">JasaKita</p>
          <p className="text-sm">© {year} JasaKita. Hak cipta dilindungi.</p>
        </div>
        <nav aria-label="Tautan footer">
          <ul className="grid grid-cols-2 gap-x-4 md:flex md:gap-x-6">
            {footerNavItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-sm text-sm transition-colors hover:text-night-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
