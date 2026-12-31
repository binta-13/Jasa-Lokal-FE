import { Awning } from "@/components/features/stall/stall";
import { Cloud, Road } from "@/components/features/street/scenery";

import { OpenStallActions } from "./open-stall-actions";

/** Pembuka: ajakan di samping warung kosong yang berdiri di tepi jalan. */
export function BecomeProviderHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-sky pt-6 text-sky-foreground md:pt-14">
      <Cloud className="top-2 right-[42%] hidden w-32 lg:block" />
      <Cloud className="top-8 right-[4%] hidden w-40 lg:block" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[1fr_17rem] md:items-end lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div className="space-y-5 md:pb-14">
          <h1
            id="hero-title"
            className="text-5xl leading-none font-extrabold tracking-tighter text-balance lg:text-7xl"
          >
            Punya keahlian? Buka lapak Anda.
          </h1>
          <p className="max-w-xl text-lg leading-snug text-pretty text-muted-foreground">
            Tawarkan jasa Anda di JasaKita dan terima pesanan dari satu akun yang sama.
          </p>
          <OpenStallActions variant="primary" />
        </div>
        <Stall />
      </div>
      <Road motorbikeClassName="left-1/3" />
    </section>
  );
}

function Stall() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-64 md:max-w-none">
      <Awning />
      <div className="bg-navy px-5 pt-14 pb-6 text-center text-3xl font-extrabold tracking-tight text-navy-foreground lg:pt-20 lg:pb-10 lg:text-5xl">
        Lapak Anda
      </div>
      <div className="-mx-2 h-4 bg-sun" />
      <div className="h-14 bg-background lg:h-24" />
    </div>
  );
}
