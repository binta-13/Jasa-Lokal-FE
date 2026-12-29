import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OrderStatus } from "@/lib/api/order";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

export type TimelineStepState = "done" | "current" | "upcoming";
export type TimelineStep = { label: string; state: TimelineStepState };

const CREATED = "Pesanan dibuat";
const MAIN_FLOW = [CREATED, "Dibayar", "Diterima", "Dikerjakan", "Selesai", "Diulas"];

/** Urutan tahap dan indeks tahap saat ini untuk tiap status. */
const TIMELINES: Record<OrderStatus, { labels: string[]; current: number }> = {
  PENDING_PAYMENT: { labels: MAIN_FLOW, current: 0 },
  PAID: { labels: MAIN_FLOW, current: 1 },
  ACCEPTED: { labels: MAIN_FLOW, current: 2 },
  IN_PROGRESS: { labels: MAIN_FLOW, current: 3 },
  COMPLETED: { labels: MAIN_FLOW, current: 4 },
  REVIEWED: { labels: MAIN_FLOW, current: 5 },
  REJECTED: { labels: [CREATED, "Dibayar", "Ditolak"], current: 2 },
  EXPIRED: { labels: [CREATED, "Kedaluwarsa"], current: 1 },
  // Bisa dibatalkan dari beberapa status dan BE tidak mengirim riwayat, jadi tahap sebelumnya
  // tidak ditampilkan.
  CANCELLED: { labels: [CREATED, "Dibatalkan"], current: 1 },
};
// Map, bukan objek biasa, agar status seperti "constructor" tidak cocok dengan prototype.
const TIMELINES_BY_STATUS = new Map(Object.entries(TIMELINES));

/** Tahap timeline untuk satu status, atau `null` bila status belum dikenal FE. */
export function getTimelineSteps(status: string): TimelineStep[] | null {
  const timeline = TIMELINES_BY_STATUS.get(status);
  if (!timeline) return null;
  return timeline.labels.map((label, index) => ({
    label,
    state: index < timeline.current ? "done" : index === timeline.current ? "current" : "upcoming",
  }));
}

const STATE_TEXTS: Record<TimelineStepState, string> = {
  done: "Sudah dilalui",
  current: "Tahap saat ini",
  upcoming: "Berikutnya",
};

/**
 * Kartu timeline status pesanan. BE tidak mengirim riwayat status, jadi hanya "Pesanan dibuat"
 * yang punya waktu. Tidak tampil sama sekali bila status belum dikenal FE.
 */
export function OrderTimeline({ status, createdAt }: { status: string; createdAt: string }) {
  const steps = getTimelineSteps(status);
  if (!steps) return null;

  return (
    <Card as="section" aria-labelledby="timeline-title">
      <CardHeader>
        <CardTitle as="h2" id="timeline-title">
          Status pesanan
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol>
          {steps.map(({ label, state }, index) => (
            <li
              key={label}
              aria-current={state === "current" ? "step" : undefined}
              className="relative flex gap-3 pb-6 last:pb-0"
            >
              {index < steps.length - 1 && (
                <span aria-hidden="true" className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-input" />
              )}
              <StepMarker state={state} />
              <div className="min-w-0 text-sm">
                <p className={cn("leading-6", state === "current" && "font-semibold", state === "upcoming" && "text-muted-foreground")}>
                  {label}
                </p>
                {index === 0 && (
                  <time dateTime={createdAt} className="block text-muted-foreground">
                    {formatDateTime(createdAt)}
                  </time>
                )}
                <p className={state === "current" ? "text-muted-foreground" : "sr-only"}>{STATE_TEXTS[state]}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

/** Bentuknya berbeda per keadaan (centang, titik, lingkaran kosong), tidak hanya warnanya. */
function StepMarker({ state }: { state: TimelineStepState }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
        state === "done" && "border-success bg-success text-success-foreground",
        state === "current" && "border-secondary",
        state === "upcoming" && "border-input",
      )}
    >
      {state === "done" && (
        <svg viewBox="0 0 24 24" fill="none" className="size-4">
          <path d="m5 12 5 5 9-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {state === "current" && <span className="size-2.5 rounded-full bg-secondary" />}
    </span>
  );
}
