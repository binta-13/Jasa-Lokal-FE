// Halaman home (JK-25): memperkenalkan JasaKita. Konten statis sampai API tersedia;
// section "provider unggulan" menyusul setelah mock/API ada (JK-07).
import type { Metadata } from "next";
import Link from "next/link";

import { ClosingCta } from "@/components/features/home/closing-cta";
import { Faq } from "@/components/features/home/faq";
import { Hero } from "@/components/features/home/hero";
import { faqs, steps } from "@/components/features/home/home-content";
import { HowItWorks } from "@/components/features/home/how-it-works";
import { ValueProps } from "@/components/features/home/value-props";
import { buttonClassName } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "JasaKita — Cari jasa lokal terpercaya" },
  description:
    "Cari, pesan, dan bayar jasa lokal terpercaya: kebersihan rumah, servis AC, perbaikan rumah, dan lainnya. Provider terverifikasi dan pembayaran aman.",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks title="Dari cari sampai beres, empat perhentian saja." steps={steps} />
      <ValueProps />
      <Faq title="Sering ditanya tetangga" items={faqs} />
      <ClosingCta
        title="Punya keahlian? Buka lapak di sini."
        description="Pakai akun yang sama untuk memesan jasa dan menerima pesanan dari tetangga sekitar."
      >
        <Link href="/jadi-provider" className={buttonClassName({ variant: "highlight", size: "lg", shape: "pill" })}>
          Gabung jadi provider
        </Link>
      </ClosingCta>
    </>
  );
}
