import { orderStatusLabel, type OrderRole, type OrderStatus } from "@/lib/api/order";
import { cn } from "@/lib/utils/cn";

const NEUTRAL = "bg-border text-muted-foreground";
const DONE = "bg-success text-success-foreground";

const STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: NEUTRAL,
  PAID: "bg-sun text-sun-foreground",
  ACCEPTED: "bg-sky text-sky-foreground",
  IN_PROGRESS: "bg-navy text-navy-foreground",
  COMPLETED: DONE,
  REVIEWED: DONE,
  REJECTED: "bg-destructive text-destructive-foreground",
  CANCELLED: NEUTRAL,
  EXPIRED: NEUTRAL,
};
// Map, bukan objek biasa, agar status seperti "constructor" tidak cocok dengan prototype.
const CLASSES_BY_STATUS = new Map<string, string>(Object.entries(STATUS_CLASSES));
// Customer yang harus membayar, jadi hanya untuknya status ini menonjol.
const CUSTOMER_CLASSES = new Map(CLASSES_BY_STATUS).set("PENDING_PAYMENT", "bg-warning text-warning-foreground");

/** Badge status pesanan. Status yang belum dikenal FE tampil netral dengan nama aslinya. */
export function OrderStatusBadge({ status, as }: { status: string; as: OrderRole }) {
  const classes = as === "customer" ? CUSTOMER_CLASSES : CLASSES_BY_STATUS;
  return (
    <span
      className={cn(
        "inline-flex max-w-full rounded-full px-3 py-1 text-xs font-bold wrap-anywhere",
        classes.get(status) ?? NEUTRAL,
      )}
    >
      {orderStatusLabel(status)}
    </span>
  );
}
