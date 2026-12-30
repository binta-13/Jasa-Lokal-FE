import { DateBox } from "@/components/ui/date-box";
import { Receipt } from "@/components/ui/receipt";
import type { CatalogService } from "@/lib/api/catalog";
import { useProvider } from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

import { parseLocalDateTime } from "./order-schemas";

/** Ringkasan layanan berbentuk struk. `scheduledAt`: isian form apa adanya, boleh kosong. */
export function OrderReceipt({ service, scheduledAt }: { service: CatalogService; scheduledAt: string }) {
  // Nama penyedia hanya informasi: bila gagal dimuat, baris ini tidak tampil (fail-open).
  const provider = useProvider(service.providerId);
  const iso = parseLocalDateTime(scheduledAt)?.toISOString() ?? "";
  const price = formatRupiah(service.price);

  return (
    <section aria-labelledby="ringkasan-layanan-title">
      <Receipt>
        <div className="flex gap-4">
          <DateBox iso={iso} placeholder />
          <div className="min-w-0 space-y-1">
            <h2
              id="ringkasan-layanan-title"
              className="text-xl leading-tight font-extrabold tracking-tight wrap-anywhere"
            >
              {service.title}
            </h2>
            {provider.data && (
              <p className="text-sm wrap-anywhere text-muted-foreground">Penyedia: {provider.data.displayName}</p>
            )}
            {iso ? (
              <p className="text-sm font-bold">
                {/* Kotak tanggal hanya hiasan, jadi screen reader mendapat tanggal lengkapnya di sini. */}
                <span className="sr-only">{formatDateTime(iso)}</span>
                <span aria-hidden="true">Pukul {scheduledAt.slice(11, 16).replace(":", ".")}</span>
              </p>
            ) : (
              <p className="text-sm font-bold">Pilih tanggal dan jam</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t-2 border-dashed border-input pt-4">
          <p className="font-bold">{service.priceType === "HOURLY" ? "Harga" : "Harga tetap"}</p>
          <p
            className={cn(
              "leading-tight font-extrabold tracking-tight wrap-anywhere",
              price.length > 12 ? "text-2xl" : "text-3xl",
            )}
          >
            {price}
            {service.priceType === "HOURLY" && (
              <span className="text-base font-semibold tracking-normal whitespace-nowrap text-muted-foreground"> / jam</span>
            )}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Total akhir dihitung sistem saat pesanan dibuat.</p>
      </Receipt>
    </section>
  );
}
