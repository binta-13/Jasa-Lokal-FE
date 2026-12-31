// Halaman ajakan untuk calon provider (JK-55). Statis: tanpa API dan tanpa cek login.
import type { Metadata } from "next";

import { providerFaqs, providerSteps } from "@/components/features/become-provider/become-provider-content";
import { BecomeProviderHero } from "@/components/features/become-provider/become-provider-hero";
import { OpenStallActions } from "@/components/features/become-provider/open-stall-actions";
import { ClosingCta } from "@/components/features/home/closing-cta";
import { Faq } from "@/components/features/home/faq";
import { HowItWorks } from "@/components/features/home/how-it-works";

const title = "Jadi Provider";
const description =
  "Buka lapak jasa Anda di JasaKita: isi profil, tunggu verifikasi admin, lalu tambah layanan dan terima pesanan dari akun yang sama.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/jadi-provider" },
  openGraph: { title, description, url: "/jadi-provider", type: "website", siteName: "JasaKita" },
};

export default function BecomeProviderPage() {
  return (
    <>
      <BecomeProviderHero />
      <HowItWorks title="Empat langkah sampai lapak buka." steps={providerSteps} />
      <Faq title="Sering ditanya calon provider" items={providerFaqs} />
      <ClosingCta title="Siap buka lapak?" description="Mulai dari profil singkat. Admin akan meninjaunya.">
        <OpenStallActions variant="highlight" />
      </ClosingCta>
    </>
  );
}
