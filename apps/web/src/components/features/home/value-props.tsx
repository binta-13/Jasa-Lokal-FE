import { Card } from "@/components/ui/card";

import { valueProps } from "./home-content";
import { HomeIcon } from "./home-icons";
import { SectionHeading } from "./section-heading";

export function ValueProps() {
  return (
    <section aria-labelledby="keunggulan-title" id="keunggulan" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-[2fr_3fr] lg:items-center">
        <SectionHeading
          id="keunggulan-title"
          eyebrow="Kenapa JasaKita"
          title="Dibuat agar Anda tenang memesan jasa"
          description="Aturan main yang sama untuk semua pesanan, dijaga oleh sistem, bukan janji."
          align="left"
        />
        <ul className="grid gap-6 sm:grid-cols-2">
          {valueProps.map((item) => (
            <Card key={item.title} as="li" variant="elevated" className="space-y-3 p-6">
              <span className="flex size-12 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <HomeIcon name={item.icon} />
              </span>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.description}</p>
            </Card>
          ))}
        </ul>
      </div>
    </section>
  );
}
