import { steps } from "./home-content";
import { SectionHeading } from "./section-heading";

export function HowItWorks() {
  return (
    <section aria-labelledby="cara-kerja-title" id="cara-kerja" className="border-y bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          id="cara-kerja-title"
          eyebrow="Cara kerja"
          title="Dari cari sampai selesai, semuanya jelas"
          description="Setiap pesanan punya status yang bisa Anda pantau di setiap langkah."
        />
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="space-y-3">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
              >
                {index + 1}
              </span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
