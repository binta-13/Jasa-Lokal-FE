import Link from "next/link";

import { categories } from "./home-content";
import { HouseIllustration } from "./house-illustrations";
import { Motorbike } from "./scenery";

/** Deretan rumah di tepi jalan: tiap rumah adalah tautan ke hasil pencarian kategorinya. Latar langitnya dari Hero. */
export function CategoryStreet() {
  return (
    <div className="pt-6 md:pt-10">
      <div className="relative">
        {/* Trotoar putih selebar layar, setinggi label nama di bawah rumah. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 bg-background" />
        <nav aria-label="Kategori jasa" className="relative mx-auto max-w-7xl">
          {/* Di HP kolom mengikuti panjang kata terpanjang di tiap nama, agar label 12px muat di layar 360px. */}
          <ul className="grid grid-cols-[68fr_54fr_61fr_62fr_60fr_55fr] items-end md:grid-cols-6">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/cari?category=${category.slug}`}
                  className="group block text-center hover:text-primary-hover focus-visible:-outline-offset-2"
                >
                  <HouseIllustration
                    slug={category.slug}
                    className="block w-full origin-bottom transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <span className="block h-12 px-0.5 pt-2 text-xs leading-tight font-bold tracking-tight md:text-sm lg:pt-3 lg:text-base">
                    {category.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div aria-hidden="true" className="relative h-16 border-t-6 border-inverse-muted bg-road md:h-21 md:border-t-8">
        <div className="absolute inset-x-0 bottom-2.5 h-1 bg-[repeating-linear-gradient(90deg,var(--sun)_0_28px,transparent_28px_52px)]" />
        {/* Tepat di atas garis jalan, di sepertiga lebar jalan. */}
        <Motorbike className="bottom-4 left-1/3 w-18 md:w-24" />
      </div>
    </div>
  );
}
