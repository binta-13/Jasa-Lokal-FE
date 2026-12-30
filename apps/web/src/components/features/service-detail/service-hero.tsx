import type { ReactNode } from "react";

type ServiceHeroProps = { heading: ReactNode; price: ReactNode; action: ReactNode };

/**
 * Bagian atas detail layanan di latar langit, dipakai halaman dan skeleton-nya. Berurutan
 * judul, harga, lalu tombol; di layar lebar label harga menggantung di kanan.
 */
export function ServiceHero({ heading, price, action }: ServiceHeroProps) {
  return (
    <div className="overflow-hidden bg-sky text-sky-foreground">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-5.5 px-4 pt-3.5 pb-7.5 sm:px-6 md:pt-10 md:pb-17 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 space-y-3.5">{heading}</div>
        <div className="flex min-w-0 items-start lg:row-span-2 lg:max-w-120 lg:pt-14">{price}</div>
        <div>{action}</div>
      </div>
    </div>
  );
}
