import type { VerificationStatus } from "@/lib/api/provider";
import { cn } from "@/lib/utils/cn";

const statusStyles: Record<VerificationStatus, { label: string; className: string }> = {
  PENDING: { label: "Menunggu verifikasi", className: "bg-secondary text-secondary-foreground" },
  VERIFIED: { label: "Terverifikasi", className: "bg-primary text-primary-foreground" },
  REJECTED: { label: "Ditolak", className: "bg-destructive text-destructive-foreground" },
};

export function ProviderStatusBadge({ status }: { status: VerificationStatus }) {
  const { label, className } = statusStyles[status];
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", className)}>{label}</span>
  );
}
