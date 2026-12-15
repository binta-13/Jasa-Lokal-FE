"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState, type RefObject } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useNotify } from "@/components/ui/use-notify";
import { useCreateService, useUpdateService, type CatalogService } from "@/lib/api/catalog";
import { errorMessage } from "@/lib/api/error-message";

import { PRICE_TYPE_OPTIONS, serviceFormSchema, type ServiceFormInput, type ServiceFormValues } from "./service-schemas";

const optionLabel = (options: SelectOption[], value: string) =>
  options.find((option) => option.value === value)?.label ?? "-";

type ServiceFormModalProps = {
  open: boolean;
  onClose: () => void;
  providerId: string;
  categoryOptions: SelectOption[];
  /** Diisi untuk mode edit. */
  service?: CatalogService;
  /** Diteruskan ke Modal (lihat `returnFocusRef` di Modal). */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** Dipanggil setelah simpan berhasil, sebelum modal ditutup. */
  onSaved?: () => void;
};

/**
 * Tambah atau edit layanan. Di mode edit, kategori dan tipe harga dikunci karena PATCH BE
 * hanya menerima judul, deskripsi, dan harga.
 */
export function ServiceFormModal({
  open,
  onClose,
  providerId,
  categoryOptions,
  service,
  returnFocusRef,
  onSaved,
}: ServiceFormModalProps) {
  const formId = useId();
  const notify = useNotify();
  const [submitError, setSubmitError] = useState<string>();
  const createMutation = useCreateService();
  const updateMutation = useUpdateService();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormInput, unknown, ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    mode: "onTouched",
    values: {
      title: service?.title ?? "",
      description: service?.description ?? "",
      categoryId: service?.categoryId ?? "",
      priceType: service?.priceType ?? "FIXED",
      price: service ? String(service.price) : "",
    },
  });

  const close = () => {
    reset();
    setSubmitError(undefined);
    onClose();
  };

  const onSubmit = async ({ price, ...values }: ServiceFormValues) => {
    setSubmitError(undefined);
    try {
      if (service) {
        await updateMutation.mutateAsync({
          id: service.id,
          title: values.title,
          description: values.description,
          price: Number(price),
        });
        notify.success("Layanan diperbarui");
      } else {
        await createMutation.mutateAsync({ ...values, providerId, price: Number(price) });
        notify.success("Layanan ditambahkan");
      }
      onSaved?.();
      close();
    } catch (error) {
      // Inline, bukan toast: modal masih terbuka (lihat Modal `error`).
      setSubmitError(`Gagal menyimpan layanan. ${errorMessage(error)}`);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={service ? "Edit layanan" : "Tambah layanan"}
      size="lg"
      closeOnBackdropClick={false}
      error={submitError}
      returnFocusRef={returnFocusRef}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" form={formId} loading={isSubmitting}>
            Simpan
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Judul layanan" required error={errors.title?.message} {...register("title")} />
        <Textarea label="Deskripsi" required error={errors.description?.message} {...register("description")} />
        {/* Mode edit: tampil read-only tanpa register (field disabled bernilai undefined di RHF). */}
        {service ? (
          <Input
            label="Kategori"
            value={optionLabel(categoryOptions, service.categoryId)}
            readOnly
            helperText="Kategori dan tipe harga tidak bisa diubah setelah layanan dibuat."
          />
        ) : (
          <Select
            label="Kategori"
            placeholder="Pilih kategori"
            options={categoryOptions}
            required
            error={errors.categoryId?.message}
            {...register("categoryId")}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {service ? (
            <Input label="Tipe harga" value={optionLabel(PRICE_TYPE_OPTIONS, service.priceType)} readOnly />
          ) : (
            <Select
              label="Tipe harga"
              options={PRICE_TYPE_OPTIONS}
              required
              error={errors.priceType?.message}
              {...register("priceType")}
            />
          )}
          <Input
            label="Harga (Rp)"
            inputMode="numeric"
            placeholder="75000"
            required
            error={errors.price?.message}
            {...register("price")}
          />
        </div>
      </form>
    </Modal>
  );
}
