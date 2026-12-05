import type { Metadata } from "next";

import { ProviderProfilePage } from "@/components/features/provider/provider-profile-page";

export const metadata: Metadata = {
  title: "Profil Provider",
};

export default function ProfilPage() {
  return <ProviderProfilePage />;
}
