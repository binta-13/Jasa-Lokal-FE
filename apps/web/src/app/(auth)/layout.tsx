import Link from "next/link";
import type { ReactNode } from "react";

import { Cloud, Road } from "@/components/features/street/scenery";
import { SkipLink } from "@/components/layout/skip-link";

/**
 * Layout ringkas untuk login dan register: tanpa navbar penuh agar fokus ke form.
 *
 * Tingginya minimal selayar dan memanjang mengikuti isi. `overflow-clip`, bukan `hidden`: hiasan
 * terpotong di tepi tanpa membuat wadah gulir sendiri, jadi yang bergulir selalu halamannya.
 */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-clip bg-sky text-sky-foreground">
      <SkipLink />
      <Cloud className="top-18 right-4.5 w-23 md:right-[9%] md:w-52" />
      <Cloud className="top-30 left-[8%] hidden w-42 md:block" />
      <header className="relative px-5 py-3.5 md:px-10 md:py-5">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md text-2xl font-extrabold tracking-tight">
          Jasa<span className="text-primary-hover">Kita</span>
        </Link>
      </header>
      <main id="konten" tabIndex={-1} className="relative flex flex-1 flex-col justify-end px-4 pt-2 focus:outline-hidden md:px-6 md:pt-0">
        {children}
      </main>
      <Road motorbikeClassName="left-1/3 md:left-[12%]" />
    </div>
  );
}
