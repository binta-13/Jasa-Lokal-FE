import Link from "next/link";

import { HouseIllustration } from "@/components/features/street/house-illustrations";
import { Road } from "@/components/features/street/scenery";

import { categories } from "./home-content";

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
      <Road motorbikeClassName="left-1/3" />
    </div>
  );
}
