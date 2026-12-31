// Halaman bantuan (JK-57a). Statis: tanpa API.
import type { Metadata } from "next";

import { Faq } from "@/components/features/home/faq";
import { helpGroups } from "@/components/features/info/info-content";
import { InfoHero } from "@/components/features/info/info-hero";

const title = "Bantuan";
const description =
  "Jawaban seputar akun, pemesanan, pembayaran dan pembatalan, ulasan, serta membuka lapak sebagai provider di JasaKita.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/bantuan" },
  openGraph: { title, description, url: "/bantuan", type: "website", siteName: "JasaKita" },
};

export default function HelpPage() {
  return (
    <>
      <InfoHero title="Ada yang bisa dibantu?" description="Pilih pertanyaan untuk membuka jawabannya." />
      <div className="pt-16 md:pt-24">
        {helpGroups.map((group) => (
          <Faq key={group.id} {...group} />
        ))}
      </div>
    </>
  );
}
