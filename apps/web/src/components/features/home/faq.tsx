import { faqs } from "./home-content";
import { SectionHeading } from "./section-heading";

export function Faq() {
  return (
    <section aria-labelledby="faq-title" id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <SectionHeading id="faq-title" eyebrow="FAQ" title="Pertanyaan yang sering diajukan" />
      {/* <details> native: bisa dibuka dengan keyboard dan screen reader tanpa JavaScript. */}
      <div className="mt-10 space-y-3">
        {faqs.map((item) => (
          <details key={item.question} className="group rounded-lg border bg-background">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg p-4 font-medium [&::-webkit-details-marker]:hidden">
              {item.question}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <p className="px-4 pb-4 text-sm text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
