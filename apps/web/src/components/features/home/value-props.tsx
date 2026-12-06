import type { ReactNode } from "react";

import { valueProps, type HomeValueProp } from "./home-content";
import { SectionHeading } from "./section-heading";

const icons: Record<HomeValueProp["icon"], ReactNode> = {
  shield: (
    <>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  star: <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7L12 3Z" />,
  tag: (
    <>
      <path d="M3 12V4h8l10 10-8 8L3 12Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
};

export function ValueProps() {
  return (
    <section aria-labelledby="keunggulan-title" id="keunggulan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading
        id="keunggulan-title"
        eyebrow="Kenapa JasaKita"
        title="Dibuat agar Anda tenang memesan jasa"
      />
      <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {valueProps.map((item) => (
          <li key={item.title} className="space-y-3">
            <span className="flex size-12 items-center justify-center rounded-lg bg-muted">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-6"
              >
                {icons[item.icon]}
              </svg>
            </span>
            <h3 className="text-lg font-semibold">{item.title}</h3>
            <p className="text-sm text-muted-foreground">{item.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
