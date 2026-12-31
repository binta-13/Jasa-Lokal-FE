// Halaman tentang JasaKita (JK-57a). Statis: tanpa API.
import type { Metadata } from "next";
import Link from "next/link";

import { ClosingCta } from "@/components/features/home/closing-cta";
import { HowItWorks } from "@/components/features/home/how-it-works";
import { SectionHeading } from "@/components/features/home/section-heading";
import { aboutSteps, audiences, paymentNotice } from "@/components/features/info/info-content";
import { InfoHero } from "@/components/features/info/info-hero";
import { buttonClassName } from "@/components/ui/button";

const title = "Tentang";
const description =
  "JasaKita mempertemukan orang yang butuh jasa lokal dengan provider yang sudah ditinjau admin. Kenali cara kerjanya.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/tentang" },
  openGraph: { title, description, url: "/tentang", type: "website", siteName: "JasaKita" },
};

export default function AboutPage() {
  return (
    <>
      <InfoHero
        title="Jasa lokal dalam satu tempat."
        description="JasaKita adalah tempat mencari dan memesan jasa lokal, sekaligus tempat provider menawarkan keahliannya."
      />
      <section aria-labelledby="untuk-siapa-title" className="mx-auto max-w-6xl space-y-9 px-4 pt-16 sm:px-6 md:pt-24">
        <SectionHeading id="untuk-siapa-title" title="Untuk siapa?" />
        <ul className="grid gap-4 md:grid-cols-2">
          {audiences.map((audience) => (
            <li key={audience.title} className="space-y-2 rounded-3xl border-2 bg-background p-6 md:p-8">
              <h3 className="text-2xl font-extrabold tracking-tight">{audience.title}</h3>
              <p className="text-muted-foreground">{audience.description}</p>
            </li>
          ))}
        </ul>
      </section>
      <HowItWorks title="Cara kerjanya" steps={aboutSteps} />
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
        <p className="rounded-2xl bg-sky px-5 py-4 font-medium text-sky-foreground">
          {paymentNotice}
        </p>
      </div>
      <ClosingCta title="Mulai dari mana?" description="Cari jasa yang Anda butuhkan, atau tawarkan keahlian Anda.">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/cari" className={buttonClassName({ variant: "highlight", size: "lg", shape: "pill" })}>
            Cari jasa
          </Link>
          <Link
            href="/jadi-provider"
            className="inline-flex min-h-11 items-center justify-center rounded-md px-4 font-bold underline underline-offset-4"
          >
            Jadi provider
          </Link>
        </div>
      </ClosingCta>
    </>
  );
}
