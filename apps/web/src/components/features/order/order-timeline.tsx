import { Motorbike } from "@/components/features/street/scenery";
import type { OrderRole, OrderStatus } from "@/lib/api/order";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import { OrderStatusBadge } from "./order-status-badge";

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

/** Pesanan berakhir tanpa selesai. */
const STOPPED_STATUSES: ReadonlySet<string> = new Set<OrderStatus>(["REJECTED", "CANCELLED", "EXPIRED"]);

/**
 * Kartu timeline status pesanan berbentuk jalan. BE tidak mengirim riwayat status, jadi hanya
 * "Pesanan dibuat" yang punya waktu. Tidak tampil sama sekali bila status belum dikenal FE.
 *
 * Mendatar bila isi kartu (bukan layar, karena ada sidebar) minimal 48rem: enam tahap muat di sana.
 */
export function OrderTimeline({ status, as, createdAt }: { status: string; as: OrderRole; createdAt: string }) {
  const steps = getTimelineSteps(status);
  if (!steps) return null;
  const stopped = STOPPED_STATUSES.has(status);

  return (
    <section
      aria-labelledby="timeline-title"
      className="@container space-y-5 overflow-hidden rounded-3xl border-2 bg-background p-5 md:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="timeline-title" className="text-xl leading-tight font-extrabold tracking-tight">
          Status pesanan
        </h2>
        <OrderStatusBadge status={status} as={as} />
      </div>
      <div className="relative @3xl:-mx-7">
        <Asphalt />
        <ol className="relative flex flex-col @3xl:flex-row @3xl:px-7">
          {steps.map(({ label, state }, index) => {
            const isStop = stopped && state === "current";
            return (
              <li
                key={label}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "relative flex min-h-19 items-center gap-4.5 @3xl:min-h-0 @3xl:flex-col @3xl:items-start @3xl:gap-4 @3xl:pr-2",
                  // Lebih lebar karena memuat waktu.
                  index === 0 ? "@3xl:flex-[1.5]" : "@3xl:flex-1",
                )}
              >
                <span
                  aria-hidden="true"
                  className="relative flex w-18 shrink-0 items-center justify-center self-stretch @3xl:h-23 @3xl:justify-start @3xl:pt-2"
                >
                  {/* Menutup garis jalan: di belakang motor, atau sesudah tanda berhenti. */}
                  {state === "current" && (
                    <span
                      className={cn(
                        "absolute left-6 w-6 bg-road",
                        stopped ? "top-1/2 bottom-0 @3xl:top-10 @3xl:left-0 @3xl:h-5 @3xl:w-screen" : "inset-y-3 @3xl:hidden",
                      )}
                    />
                  )}
                  {state === "current" && !stopped ? (
                    <Motorbike className="top-1/2 left-1 w-16 -translate-y-1/2 motion-safe:@max-3xl:animate-none @3xl:left-0 @3xl:w-24" />
                  ) : (
                    <StepMarker state={state} isStop={isStop} />
                  )}
                </span>
                <div className="min-w-0 py-2 text-sm @3xl:py-0">
                  <p
                    className={cn(
                      "text-base leading-6 wrap-anywhere",
                      state === "current" ? "font-extrabold" : "font-semibold",
                      state === "upcoming" && "text-muted-foreground",
                      isStop && "text-destructive",
                    )}
                  >
                    {label}
                  </p>
                  {index === 0 && (
                    <time dateTime={createdAt} className="block text-muted-foreground">
                      {formatDateTime(createdAt)}
                    </time>
                  )}
                  <p className={state === "current" ? "text-muted-foreground" : "sr-only"}>
                    {isStop ? "Pesanan berhenti di sini" : STATE_TEXTS[state]}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Jalan di belakang tanda tahap: tegak di kiri, atau mendatar selebar kartu. */
function Asphalt() {
  return (
    <div
      aria-hidden="true"
      className="absolute top-0 left-0 h-full w-18 rounded-3xl bg-road @3xl:h-23 @3xl:w-full @3xl:rounded-none @3xl:border-t-8 @3xl:border-inverse-muted"
    >
      <div className="mx-auto h-full w-1 bg-[repeating-linear-gradient(180deg,var(--sun)_0_14px,transparent_14px_28px)] @3xl:hidden" />
      <div className="absolute inset-x-0 top-1/2 hidden h-1 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--sun)_0_28px,transparent_28px_52px)] @3xl:block" />
    </div>
  );
}

/** Bentuknya berbeda per keadaan (centang, silang, lingkaran kosong), tidak hanya warnanya. */
function StepMarker({ state, isStop }: { state: TimelineStepState; isStop: boolean }) {
  return (
    <span
      className={cn(
        "relative grid size-9.5 place-items-center rounded-full border-5 border-background text-background",
        state === "done" ? "bg-success" : isStop ? "bg-destructive" : "bg-road",
      )}
    >
      {state !== "upcoming" && (
        <svg viewBox="0 0 24 24" fill="none" className="size-5">
          <path
            d={isStop ? "m6 6 12 12M18 6 6 18" : "m5 12 5 5 9-10"}
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}
