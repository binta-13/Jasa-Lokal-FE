import Link from "next/link";

import { Card, CardDescription, CardTitle } from "@/components/ui/card";

import { categories } from "./home-content";
import { HomeIcon } from "./home-icons";
import { SectionHeading } from "./section-heading";

export function CategoryGrid() {
  return (
    <section aria-labelledby="kategori-title" id="kategori" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <SectionHeading
        id="kategori-title"
        eyebrow="Kategori"
        title="Jasa yang paling sering dicari"
        description="Pilih kategori untuk melihat provider di sekitar Anda."
      />
      <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card
            key={category.slug}
            as="li"
            className="group relative transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-lg"
          >
            <div className="flex h-full flex-col gap-4 p-6">
              <span className="flex size-12 items-center justify-center rounded-lg bg-muted transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <HomeIcon name={category.icon} />
              </span>
              <div className="flex-1 space-y-2">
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
              <span aria-hidden="true" className="inline-flex items-center gap-1 text-sm font-medium">
                Lihat jasa
                <HomeIcon
                  name="arrowRight"
                  className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </span>
            </div>
          </Card>
        ))}
      </ul>
    </section>
  );
}
