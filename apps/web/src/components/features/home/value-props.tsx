import { cn } from "@/lib/utils/cn";

import { valueProps } from "./home-content";
import { SectionHeading } from "./section-heading";
import { ValuePropArt, type ValuePropArtName } from "./value-prop-art";

const styles: Record<ValuePropArtName, { card: string; art: string }> = {
  seal: { card: "bg-primary text-primary-foreground lg:col-span-3", art: "w-24 rotate-12 md:w-40 lg:self-end" },
  tag: { card: "bg-sun text-sun-foreground lg:col-span-2", art: "w-34 -rotate-6 md:w-56" },
  stars: { card: "bg-teal text-teal-foreground lg:col-span-2", art: "w-34 md:w-64" },
  card: { card: "bg-sky text-sky-foreground lg:col-span-3", art: "w-34 rotate-6 md:w-56 lg:self-end" },
};

export function ValueProps() {
  return (
    <section
      aria-labelledby="keunggulan-title"
      id="keunggulan"
      className="mx-auto max-w-6xl space-y-7 px-4 pb-16 sm:px-6 md:space-y-10 md:pb-24"
    >
      <SectionHeading id="keunggulan-title" title="Pesan jasa tanpa waswas." />
      <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-5">
        {valueProps.map((item) => (
          <li
            key={item.title}
            className={cn(
              "flex min-h-72 flex-col gap-6 overflow-hidden rounded-3xl p-4 md:p-9",
              styles[item.art].card,
            )}
          >
            <ValuePropArt name={item.art} className={cn("max-w-full", styles[item.art].art)} />
            <div className="mt-auto max-w-md space-y-2">
              <h3 className="text-lg leading-tight font-extrabold tracking-tight md:text-2xl">{item.title}</h3>
              <p className="text-sm md:text-base">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
