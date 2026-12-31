import { Cloud, Road } from "@/components/features/street/scenery";

/** Pembuka halaman informasi: judul di atas jalan, tanpa tombol. */
export function InfoHero({ title, description }: { title: string; description: string }) {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-sky pt-8 text-sky-foreground md:pt-14">
      <Cloud className="top-8 right-[4%] hidden w-40 lg:block" />
      <div className="relative mx-auto max-w-6xl space-y-5 px-4 pb-10 sm:px-6 md:pb-14">
        <h1
          id="hero-title"
          className="max-w-4xl text-5xl leading-none font-extrabold tracking-tighter text-balance lg:text-7xl"
        >
          {title}
        </h1>
        <p className="max-w-xl text-lg leading-snug text-pretty text-muted-foreground">{description}</p>
      </div>
      <Road motorbikeClassName="left-1/3" />
    </section>
  );
}
