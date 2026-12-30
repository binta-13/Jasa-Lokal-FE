import { Cloud } from "@/components/features/street/scenery";

import { CategoryStreet } from "./category-street";

/** Satu pemandangan berlatar langit: judul dan pencarian, lalu deretan rumah dan jalan di bawahnya. */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-sky pt-6 text-sky-foreground md:pt-14">
      <Cloud className="top-32 right-5 w-24 md:top-4 xl:top-10 xl:right-[6%] xl:w-48" />
      <Cloud className="top-30 left-[5%] hidden w-38 xl:block" />

      <div className="relative mx-auto flex max-w-4xl flex-col gap-4 px-4 sm:px-6 md:items-center md:gap-6 md:text-center">
        <h1
          id="hero-title"
          className="text-5xl leading-none font-extrabold tracking-tighter text-balance md:text-7xl lg:text-[5.25rem]"
        >
          <span className="md:block">Butuh tukang?</span> <span className="md:block">Ada di gang sebelah.</span>
        </h1>
        <p className="max-w-xl text-lg leading-snug text-pretty text-muted-foreground">
          Servis AC, bersih rumah, sampai pindahan. Temukan penyedia jasa terverifikasi di kota Anda.
        </p>

        {/* Form GET biasa: tetap berfungsi tanpa JavaScript. */}
        <form
          action="/cari"
          method="get"
          role="search"
          aria-label="Cari jasa"
          className="flex w-full max-w-xl items-center gap-2 rounded-full bg-background p-1.5 shadow-lg has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring"
        >
          <label htmlFor="hero-q" className="sr-only">
            Jasa apa yang Anda butuhkan?
          </label>
          <input
            id="hero-q"
            name="q"
            type="search"
            placeholder="Butuh jasa apa?"
            className="h-12 min-w-0 flex-1 rounded-full bg-transparent pl-5 text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden"
          />
          <button
            type="submit"
            className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground transition-colors hover:bg-primary-hover md:w-28"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              className="size-6 md:hidden"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <span className="sr-only md:not-sr-only">Cari</span>
          </button>
        </form>
      </div>

      <CategoryStreet />
    </section>
  );
}
