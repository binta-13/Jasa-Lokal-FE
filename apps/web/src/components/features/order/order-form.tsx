"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { CatalogService } from "@/lib/api/catalog";
import { useCreateOrder, type CreatedOrder } from "@/lib/api/order";
import { useProvider } from "@/lib/api/provider-directory";
import { formatRupiah } from "@/lib/utils/format";

import { describeOrderError, type OrderSubmitError } from "./order-errors";
import {
  minScheduleValue,
  NOTES_MAX,
  orderFormSchema,
  toCreateOrderInput,
  type OrderFormInput,
  type OrderFormValues,
} from "./order-schemas";

type BlockingError = Extract<OrderSubmitError, { kind: "blocking" }>;

type OrderFormProps = {
  service: CatalogService;
  onCreated: (order: CreatedOrder) => void;
  /** Ambil ulang data layanan; `true` bila berhasil. */
  onReloadService: () => Promise<boolean>;
};

/** "WIB", "WITA", dst. dari zona browser; nama zona IANA bila singkatan tidak tersedia. */
function localTimeZoneLabel(): string {
  const part = new Intl.DateTimeFormat("id-ID", { timeZoneName: "short" })
    .formatToParts(new Date())
    .find((item) => item.type === "timeZoneName");
  return part?.value ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function OrderForm({ service, onCreated, onReloadService }: OrderFormProps) {
  const createOrder = useCreateOrder();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<OrderFormInput, unknown, OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    mode: "onTouched",
    defaultValues: { scheduledAt: "", address: "", notes: "" },
  });

  // Dihitung sekali saat form tampil; jadwal yang sempat lewat tetap ditolak validasi.
  const [minSchedule] = useState(() => minScheduleValue());
  const [timeZone] = useState(localTimeZoneLabel);
  // Sama dengan validasi dan nilai yang dikirim (setelah trim).
  const notesLength = useWatch({ control, name: "notes" }).trim().length;

  const [blocking, setBlocking] = useState<BlockingError | null>(null);
  const [reloading, setReloading] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  // Ref, bukan isPending/isSubmitting: dua submit di tick yang sama sama-sama melihat state lama.
  const submittingRef = useRef(false);

  useEffect(() => {
    if (blocking) alertRef.current?.focus();
  }, [blocking]);

  const showError = (error: OrderSubmitError) => {
    switch (error.kind) {
      case "field":
        setError(error.field, { type: "server", message: error.message }, { shouldFocus: true });
        return;
      case "blocking":
        // Hanya alert inline (role="alert"), tanpa toast agar tidak diumumkan dua kali.
        setBlocking(error);
        return;
      case "retry":
        toast({ variant: "error", title: "Gagal membuat pesanan", description: error.message });
        return;
      case "silent":
        return;
    }
  };

  const onSubmit = async (values: OrderFormValues) => {
    if (submittingRef.current || blocking) return;
    submittingRef.current = true;
    try {
      onCreated(await createOrder.mutateAsync(toCreateOrderInput(values, service)));
    } catch (error) {
      showError(describeOrderError(error));
    } finally {
      // Dilepas agar kirim ulang tetap mungkin setelah error sementara.
      submittingRef.current = false;
    }
  };

  const reloadService = async () => {
    setReloading(true);
    try {
      if (await onReloadService()) setBlocking(null);
    } finally {
      setReloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ServiceSummary service={service} />

      <section aria-labelledby="detail-pesanan-title" className="space-y-4">
        <h2 id="detail-pesanan-title" className="text-lg font-semibold text-foreground">
          Detail pesanan
        </h2>
        {/* noValidate: validasi oleh Zod agar pesan error konsisten, bukan bubble bawaan browser.
            handleSubmit dipanggil di dalam handler karena onSubmit membaca ref (aturan react-hooks/refs). */}
        <form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-4">
          <Input
            label="Tanggal dan jam"
            type="datetime-local"
            min={minSchedule}
            required
            helperText={`Waktu setempat (${timeZone}).`}
            error={errors.scheduledAt?.message}
            {...register("scheduledAt")}
          />
          <Textarea
            label="Alamat lengkap"
            rows={3}
            autoComplete="street-address"
            required
            error={errors.address?.message}
            {...register("address")}
          />
          <Textarea
            label="Catatan untuk penyedia (opsional)"
            helperText={`${notesLength}/${NOTES_MAX}`}
            error={errors.notes?.message}
            {...register("notes")}
          />

          {blocking && (
            <div
              ref={alertRef}
              role="alert"
              tabIndex={-1}
              className="space-y-3 rounded-lg border border-destructive bg-background p-4 focus:outline-hidden"
            >
              <p className="text-sm text-foreground">{blocking.message}</p>
              {blocking.action === "reload-service" && (
                <Button variant="outline" size="sm" loading={reloading} onClick={() => void reloadService()}>
                  Muat ulang data layanan
                </Button>
              )}
              {blocking.action === "search-other" && (
                <Link href="/cari" className={buttonClassName({ variant: "outline", size: "sm" })}>
                  Cari layanan lain
                </Link>
              )}
            </div>
          )}

          <Button type="submit" size="lg" loading={isSubmitting} disabled={Boolean(blocking)} className="w-full sm:w-auto">
            Kirim pesanan
          </Button>
        </form>
      </section>
    </div>
  );
}

function ServiceSummary({ service }: { service: CatalogService }) {
  // Nama penyedia hanya informasi: bila gagal dimuat, baris ini tidak tampil (fail-open).
  const provider = useProvider(service.providerId);

  return (
    <section aria-labelledby="ringkasan-layanan-title">
      <Card>
        <CardContent className="space-y-1 pt-6">
          <h2 id="ringkasan-layanan-title" className="text-lg font-semibold text-foreground">
            {service.title}
          </h2>
          {provider.data && <p className="text-sm text-muted-foreground">Penyedia: {provider.data.displayName}</p>}
          <p className="pt-1 font-semibold text-foreground">
            {formatRupiah(service.price)}
            {service.priceType === "HOURLY" && <span className="font-normal text-muted-foreground"> / jam</span>}
          </p>
          <p className="text-sm text-muted-foreground">Total akhir dihitung sistem saat pesanan dibuat.</p>
        </CardContent>
      </Card>
    </section>
  );
}
