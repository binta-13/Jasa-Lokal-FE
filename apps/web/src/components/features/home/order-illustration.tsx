import { cn } from "@/lib/utils/cn";

import { HomeIcon } from "./home-icons";

const timeline = [
  { label: "Diterima provider", state: "done" },
  { label: "Pembayaran terkonfirmasi", state: "done" },
  { label: "Sedang dikerjakan", state: "current" },
  { label: "Selesai dan diulas", state: "upcoming" },
] as const;

/**
 * Ilustrasi dekoratif alur status pesanan di hero. Bukan data nyata:
 * disembunyikan dari screen reader karena isinya sudah dijelaskan di section "Cara kerja".
 */
export function OrderIllustration() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md select-none">
      <div className="rounded-xl border bg-background p-6 shadow-lg">
        <div className="flex items-center justify-between gap-4 border-b pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <HomeIcon name="snowflake" className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Servis AC</p>
              <p className="text-xs text-muted-foreground">Contoh pesanan</p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">Dalam proses</span>
        </div>

        <ol className="mt-4 space-y-4">
          {timeline.map((step) => (
            <li key={step.label} className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                  step.state === "done" && "border-primary bg-primary text-primary-foreground",
                  step.state === "current" && "border-primary",
                  step.state === "upcoming" && "border-border",
                )}
              >
                {step.state === "done" && <HomeIcon name="check" className="size-4" />}
                {step.state === "current" && (
                  <span className="size-2.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
                )}
              </span>
              <span
                className={cn("text-sm", step.state === "upcoming" ? "text-muted-foreground" : "font-medium")}
              >
                {step.label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-lg border bg-background px-4 py-3 shadow-md sm:flex">
        <span className="flex size-7 items-center justify-center rounded-full bg-success text-success-foreground">
          <HomeIcon name="shield" className="size-4" />
        </span>
        <span className="text-sm font-medium">Provider terverifikasi</span>
      </div>
    </div>
  );
}
