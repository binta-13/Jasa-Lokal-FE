import Link from "next/link";

import { DAY_OPTIONS } from "@/components/features/provider/provider-schemas";
import type { AvailabilitySlot } from "@/lib/api/provider";
import { cn } from "@/lib/utils/cn";

// Senin lebih dulu; nilai hari mengikuti DAY_OPTIONS (0 = Minggu).
const WEEK = [...DAY_OPTIONS.slice(1), ...DAY_OPTIONS.slice(0, 1)];

/** "08:00" -> "08.00" */
const formatTime = (time: string) => time.slice(0, 5).replace(":", ".");

/** Jam buka per hari. Satu hari bisa punya beberapa rentang. */
export function OpeningHours({ slots }: { slots: AvailabilitySlot[] }) {
  const sorted = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <section aria-labelledby="jam-buka-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="jam-buka-title" className="text-xl font-extrabold tracking-tight">
          Jam buka
        </h2>
        <Link
          href="/dashboard/profil"
          className="inline-flex min-h-11 items-center rounded-sm text-sm font-bold underline underline-offset-4 hover:text-primary-hover"
        >
          Ubah jam buka
        </Link>
      </div>
      {slots.length === 0 ? (
        <p className="rounded-3xl bg-sky p-6 font-semibold text-sky-foreground">Jam buka belum diatur.</p>
      ) : (
        <ul className="flex flex-wrap gap-2 text-center">
          {WEEK.map(({ value, label }) => {
            const ranges = sorted.filter((slot) => String(slot.dayOfWeek) === value);
            return (
              <li
                key={value}
                className={cn("flex-[1_1_5.5rem] rounded-2xl px-1 py-3", ranges.length > 0 ? "bg-sky" : "bg-border")}
              >
                <p className="font-extrabold">
                  <span aria-hidden="true">{label.slice(0, 3)}</span>
                  <span className="sr-only">{label}</span>
                </p>
                {ranges.length === 0 && <p className="text-xs text-muted-foreground">Tutup</p>}
                {ranges.map((slot) => (
                  <p key={slot.id} className="text-xs whitespace-nowrap text-muted-foreground">
                    {formatTime(slot.startTime)}
                    <span aria-hidden="true">–</span>
                    <span className="sr-only"> sampai </span>
                    {formatTime(slot.endTime)}
                  </p>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
