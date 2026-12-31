import { cn } from "@/lib/utils/cn";

import type { HomeStep } from "./home-content";
import { SectionHeading } from "./section-heading";

const badgeTones = [
  "bg-primary text-primary-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-teal text-teal-foreground",
  "bg-sun text-sun-foreground",
];

export function HowItWorks({ title, steps }: { title: string; steps: HomeStep[] }) {
  return (
    <section
      aria-labelledby="cara-kerja-title"
      id="cara-kerja"
      className="mx-auto max-w-6xl space-y-9 px-4 py-16 sm:px-6 md:space-y-14 md:py-24"
    >
      <SectionHeading id="cara-kerja-title" title={title} />
      <ol className="lg:grid lg:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.title} className="relative flex gap-4 pb-9 last:pb-0 lg:flex-col lg:pb-0">
            {/* Garis ke perhentian berikutnya: tegak di layar kecil, mendatar di desktop. */}
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-15 bottom-1 left-6 w-1 bg-[repeating-linear-gradient(180deg,var(--sun)_0_12px,transparent_12px_20px)] lg:top-6 lg:right-0 lg:bottom-auto lg:left-14 lg:h-1 lg:w-auto lg:bg-[repeating-linear-gradient(90deg,var(--sun)_0_16px,transparent_16px_28px)]"
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "grid size-13 shrink-0 place-items-center rounded-full rounded-bl-lg text-xl font-extrabold",
                badgeTones[index % badgeTones.length],
              )}
            >
              {index + 1}
            </span>
            <div className="space-y-1 pt-1 lg:pr-8">
              <h3 className="text-xl font-bold">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
