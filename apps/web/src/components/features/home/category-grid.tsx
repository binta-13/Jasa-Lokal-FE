import Link from "next/link";

import { Card, CardDescription, CardTitle } from "@/components/ui/card";

import { categories } from "./home-content";
import { SectionHeading } from "./section-heading";

export function CategoryGrid() {
  return (
    <section aria-labelledby="kategori-title" id="kategori" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading
        id="kategori-title"
        eyebrow="Kategori"
        title="Jasa yang paling sering dicari"
        description="Pilih kategori untuk melihat provider di sekitar Anda."
      />
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card
            key={category.slug}
            as="li"
            className="relative transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md"
          >
            <div className="flex items-center gap-4 p-4 sm:p-6">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-lg font-bold"
              >
                {category.name.charAt(0)}
              </span>
              <div className="space-y-1">
                <CardTitle>
                  {/* Link membentang ke seluruh kartu lewat pseudo-element. */}
                  <Link
                    href={`/cari?category=${category.slug}`}
                    className="after:absolute after:inset-0 focus-visible:outline-hidden"
                  >
                    {category.name}
                  </Link>
                </CardTitle>
                <CardDescription>{category.description}</CardDescription>
              </div>
            </div>
          </Card>
        ))}
      </ul>
    </section>
  );
}
