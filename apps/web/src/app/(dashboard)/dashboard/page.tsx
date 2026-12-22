import type { Metadata } from "next";

import { DashboardOverview } from "@/components/features/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Dasbor",
};

export default function DashboardPage() {
  return <DashboardOverview />;
}
