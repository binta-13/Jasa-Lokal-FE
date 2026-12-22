import Link from "next/link";

import { footerNavItems } from "./nav-config";

export function SiteFooter() {
  // Halaman publik dirender statis: tahun terkunci saat build.
  const year = new Date().getFullYear();

  return (
    <footer className="bg-inverse text-inverse-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm">
          © {year} <span className="font-semibold text-inverse-foreground">JasaKita</span>. Hak cipta dilindungi.
        </p>
        <nav aria-label="Tautan footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {footerNavItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="rounded-sm text-sm transition-colors hover:text-inverse-foreground">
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
