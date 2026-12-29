import { orderStatusLabel, type OrderStatus } from "@/lib/api/order";
import { cn } from "@/lib/utils/cn";

const NEUTRAL = "bg-muted text-muted-foreground";
const ACTIVE = "bg-secondary text-secondary-foreground";
const DONE = "bg-success text-success-foreground";

const STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-warning text-warning-foreground",
  PAID: ACTIVE,
  ACCEPTED: ACTIVE,
  IN_PROGRESS: ACTIVE,
  COMPLETED: DONE,
  REVIEWED: DONE,
  REJECTED: "bg-destructive text-destructive-foreground",
  CANCELLED: NEUTRAL,
  EXPIRED: NEUTRAL,
};
// Map, bukan objek biasa, agar status seperti "constructor" tidak cocok dengan prototype.
const CLASSES_BY_STATUS = new Map<string, string>(Object.entries(STATUS_CLASSES));

/** Badge status pesanan. Status yang belum dikenal FE tampil netral dengan nama aslinya. */
export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
        CLASSES_BY_STATUS.get(status) ?? NEUTRAL,
      )}
    >
      {orderStatusLabel(status)}
    </span>
  );
}
