// Halaman home (JK-25): memperkenalkan JasaKita. Konten statis sampai API tersedia;
// section "provider unggulan" menyusul setelah mock/API ada (JK-07).
import type { Metadata } from "next";

import { CategoryGrid } from "@/components/features/home/category-grid";
import { Faq } from "@/components/features/home/faq";
import { Hero } from "@/components/features/home/hero";
import { HowItWorks } from "@/components/features/home/how-it-works";
import { ProviderCta } from "@/components/features/home/provider-cta";
import { ValueProps } from "@/components/features/home/value-props";

export const metadata: Metadata = {
  title: { absolute: "JasaKita — Cari jasa lokal terpercaya" },
  description:
    "Cari, pesan, dan bayar jasa lokal terpercaya: kebersihan rumah, servis AC, perbaikan rumah, dan lainnya. Provider terverifikasi dan pembayaran aman.",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryGrid />
      <HowItWorks />
      <ValueProps />
      <ProviderCta />
      <Faq />
    </>
  );
}
