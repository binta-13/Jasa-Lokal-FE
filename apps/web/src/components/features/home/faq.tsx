import type { HomeFaq } from "./home-content";
import { SectionHeading } from "./section-heading";

export function Faq({ title, items }: { title: string; items: HomeFaq[] }) {
  return (
    <section
      aria-labelledby="faq-title"
      id="faq"
      className="mx-auto grid max-w-6xl gap-6 px-4 pb-18 sm:px-6 md:pb-28 lg:grid-cols-[1fr_2fr] lg:gap-16"
    >
      <SectionHeading id="faq-title" title={title} />
      {/* <details> native: bisa dibuka dengan keyboard dan screen reader tanpa JavaScript. */}
      <div className="border-t-2 border-foreground">
        {items.map((item, index) => (
          <details key={item.question} open={index === 0} className="group border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {item.question}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <p className="max-w-xl pb-6 text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
