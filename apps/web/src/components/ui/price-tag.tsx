import type { PriceType } from "@/lib/api/search-types";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/format";

const TYPE_LABELS: Record<PriceType, string> = { FIXED: "Harga tetap", HOURLY: "Per jam" };
export type PriceTagSize = "md" | "lg";

/** `longPrice`: harga dengan karakter lebih banyak dari ini ditulis dengan `small`. */
const SIZES = {
  md: {
    tag: "gap-3 rounded-r-2xl py-3 pr-4 pl-6 [clip-path:polygon(1.25rem_0,100%_0,100%_100%,1.25rem_100%,0_50%)] md:pr-5",
    dot: "size-2.5",
    longPrice: 14, // "Rp 999.999.999", harga terbesar dari form layanan
    normal: "text-2xl",
    small: "text-base",
    label: "text-xs",
  },
  lg: {
    tag: "gap-4 rounded-r-3xl py-5 pr-5 pl-6 [clip-path:polygon(1.75rem_0,100%_0,100%_100%,1.75rem_100%,0_50%)] md:gap-6 md:py-9 md:pr-11 md:pl-10 md:[clip-path:polygon(3.5rem_0,100%_0,100%_100%,3.5rem_100%,0_50%)]",
    dot: "size-3.5 md:size-5.5",
    longPrice: 10, // "Rp 999.999"
    normal: "text-4xl md:text-6xl",
    small: "text-2xl md:text-4xl",
    label: "pt-1 text-sm md:text-lg",
  },
} satisfies Record<PriceTagSize, Record<string, string | number>>;

/** Label harga layanan berbentuk label gantung. */
export function PriceTag({ price, priceType, size = "md" }: { price: number; priceType: PriceType; size?: PriceTagSize }) {
  const text = formatRupiah(price);
  const styles = SIZES[size];
  return (
    <div className={cn("flex max-w-full items-center self-start bg-inverse text-inverse-foreground", styles.tag)}>
      <span aria-hidden="true" className={cn("shrink-0 rounded-full bg-sun", styles.dot)} />
      <div className="min-w-0 leading-tight">
        <p className={cn("font-extrabold tracking-tight wrap-anywhere", text.length > styles.longPrice ? styles.small : styles.normal)}>
          {text}
        </p>
        <p className={cn("font-semibold", styles.label)}>{TYPE_LABELS[priceType]}</p>
      </div>
    </div>
  );
}
