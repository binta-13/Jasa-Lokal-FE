import type { Metadata } from "next";

import { MyServices } from "@/components/features/catalog/my-services";

export const metadata: Metadata = {
  title: "Layanan Saya",
};

export default function LayananPage() {
  return <MyServices />;
}
