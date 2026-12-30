import Link from "next/link";
import { useRef, type ComponentProps } from "react";

import { DateBox } from "@/components/ui/date-box";
import type { Order, OrderRole, OrderStatus } from "@/lib/api/order";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

import { OrderCardActions } from "./order-card-actions";
import { OrderStatusBadge } from "./order-status-badge";
import { orderDetailHref, orderReviewHref } from "./order-views";

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm text-sm font-bold underline underline-offset-4 hover:text-primary-hover";
const REVIEW_STATUS: OrderStatus = "COMPLETED";

type OrderCardProps = { order: Order; as: OrderRole; headingLevel?: "h2" | "h3" } & Pick<
  ComponentProps<typeof OrderCardActions>,
  "doneFocusRef" | "onBusyChange"
>;

/** Kartu pesanan di daftar dan Ringkasan, untuk customer dan provider. */
export function OrderCard({ order, as, headingLevel: Heading = "h2", ...actionProps }: OrderCardProps) {
  const schedule = formatDateTime(order.scheduledAt);
  const orderName = `${order.serviceTitle}, ${schedule}`;
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-3xl border-2 bg-background p-4 md:p-5.5">
      <div className="flex gap-3.5 md:gap-5">
        <DateBox iso={order.scheduledAt} />
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Badge tampil di atas judul, tetapi dibaca sesudahnya. */}
          <div className="flex flex-col-reverse items-start gap-1.5">
            {/* Menerima fokus setelah aksi selesai; -1 agar tidak masuk urutan Tab. */}
            <Heading
              ref={titleRef}
              tabIndex={-1}
              className="max-w-full rounded-sm text-xl leading-tight font-extrabold tracking-tight break-words focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {order.serviceTitle}
            </Heading>
            <OrderStatusBadge status={order.status} as={as} />
          </div>
          <dl className="space-y-1.5 text-sm">
            <Row label="Jadwal" value={schedule} strong />
            <Row label="Total" value={formatRupiah(order.totalPrice)} strong />
            <Row label="Alamat" value={order.address} />
            {order.notes && <Row label="Catatan" value={order.notes} showLabel />}
          </dl>
          <div className="flex flex-wrap gap-x-5">
            <Link
              href={orderDetailHref(as, order.orderId)}
              aria-label={`Lihat detail pesanan ${orderName}`}
              className={linkClass}
            >
              Lihat detail
            </Link>
            {as === "customer" && order.status === REVIEW_STATUS && (
              <Link
                href={orderReviewHref(order.orderId)}
                aria-label={`Beri ulasan untuk pesanan ${orderName}`}
                className={linkClass}
              >
                Beri ulasan
              </Link>
            )}
          </div>
        </div>
      </div>
      <OrderCardActions order={order} as={as} titleRef={titleRef} {...actionProps} />
    </li>
  );
}

/** Label yang sudah jelas dari isinya hanya untuk screen reader. */
function Row({ label, value, strong, showLabel }: { label: string; value: string; strong?: boolean; showLabel?: boolean }) {
  return (
    <div className={strong ? "font-bold" : "text-muted-foreground"}>
      <dt className={showLabel ? "inline after:content-[':_']" : "sr-only"}>{label}</dt>
      <dd className={cn("whitespace-pre-line break-words", showLabel && "inline")}>{value}</dd>
    </div>
  );
}
