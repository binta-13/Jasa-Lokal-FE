import type { PriceType } from "@/lib/api/search-types";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/format";

const TYPE_LABELS: Record<PriceType, string> = { FIXED: "Harga tetap", HOURLY: "Per jam" };
/** "Rp 999.999.999", harga terbesar dari form layanan. Yang lebih panjang ditulis lebih kecil. */
const LONG_PRICE = 14;

/** Label harga layanan berbentuk label gantung. */
export function PriceTag({ price, priceType }: { price: number; priceType: PriceType }) {
  const text = formatRupiah(price);
  return (
    <div className="flex max-w-full items-center gap-3 self-start rounded-r-2xl bg-inverse py-3 pr-4 pl-6 text-inverse-foreground [clip-path:polygon(1.25rem_0,100%_0,100%_100%,1.25rem_100%,0_50%)] md:pr-5">
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-sun" />
      <div className="min-w-0 leading-tight">
        <p className={cn("font-extrabold tracking-tight wrap-anywhere", text.length > LONG_PRICE ? "text-base" : "text-2xl")}>
          {text}
        </p>
        <p className="text-xs font-semibold">{TYPE_LABELS[priceType]}</p>
      </div>
    </div>
  );
}
