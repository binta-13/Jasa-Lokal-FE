"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { useFieldArray, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useNotify } from "@/components/ui/use-notify";
import { useReplaceAvailability, type AvailabilitySlot } from "@/lib/api/provider";

import { availabilityFormSchema, DAY_OPTIONS, type AvailabilityFormValues } from "./provider-schemas";

const toFormSlots = (slots: AvailabilitySlot[]) =>
  [...slots]
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
    .map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek: String(dayOfWeek), startTime, endTime }));

/** Jadwal ketersediaan. Disimpan sekaligus: BE mengganti seluruh jadwal lama. */
export function AvailabilityForm({ slots }: { slots: AvailabilitySlot[] }) {
  const notify = useNotify();
  const replaceMutation = useReplaceAvailability();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<AvailabilityFormValues>({
    resolver: zodResolver(availabilityFormSchema),
    mode: "onTouched",
    values: { slots: toFormSlots(slots) },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "slots" });

  // Tombol Hapus yang diklik ikut hilang bersama barisnya. Setelah baris dihapus, fokus pindah ke
  // tombol Hapus baris yang kini menempati posisinya, baris sebelumnya, atau "Tambah jadwal".
  const removeButtonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const focusAfterRemoveRef = useRef<number | null>(null);

  useEffect(() => {
    const index = focusAfterRemoveRef.current;
    if (index === null) return;
    focusAfterRemoveRef.current = null;
    const target = fields.length > 0 ? removeButtonsRef.current[Math.min(index, fields.length - 1)] : null;
    (target ?? addButtonRef.current)?.focus();
  }, [fields]);

  const removeSlot = (index: number) => {
    focusAfterRemoveRef.current = index;
    remove(index);
  };

  const onSubmit = async (values: AvailabilityFormValues) => {
    try {
      await replaceMutation.mutateAsync(values.slots.map((slot) => ({ ...slot, dayOfWeek: Number(slot.dayOfWeek) })));
      notify.success("Jadwal disimpan");
    } catch (error) {
      notify.error("Gagal menyimpan jadwal", error);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground">Belum ada jadwal. Tambahkan hari dan jam Anda menerima pesanan.</p>
      )}
      <ul className="@container space-y-3">
        {fields.map((field, index) => {
          const slotErrors = errors.slots?.[index];
          return (
            <li key={field.id}>
              {/* fieldset + legend: label Hari/Mulai/Selesai berulang di tiap baris, jadi screen
                  reader perlu tahu baris mana yang sedang diisi ("Jadwal 2, Hari"). */}
              <fieldset className="grid min-w-0 grid-cols-2 items-start gap-3 rounded-3xl border-2 bg-background p-4 @sm:grid-cols-[1fr_1fr_auto]">
                <legend className="sr-only">Jadwal {index + 1}</legend>
                <Select
                  label="Hari"
                  size="lg"
                  shape="soft"
                  className="col-span-full"
                  options={DAY_OPTIONS}
                  error={slotErrors?.dayOfWeek?.message}
                  {...register(`slots.${index}.dayOfWeek`)}
                />
                <Input
                  label="Mulai"
                  size="lg"
                  shape="soft"
                  type="time"
                  error={slotErrors?.startTime?.message}
                  {...register(`slots.${index}.startTime`)}
                />
                <Input
                  label="Selesai"
                  size="lg"
                  shape="soft"
                  type="time"
                  error={slotErrors?.endTime?.message}
                  {...register(`slots.${index}.endTime`)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  shape="pill"
                  className="justify-self-start @sm:mt-7.5"
                  aria-label={`Hapus jadwal ${index + 1}`}
                  ref={(element) => {
                    removeButtonsRef.current[index] = element;
                  }}
                  onClick={() => removeSlot(index)}
                >
                  Hapus
                </Button>
              </fieldset>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          ref={addButtonRef}
          type="button"
          variant="outline"
          size="lg"
          shape="pill"
          onClick={() => append({ dayOfWeek: "1", startTime: "08:00", endTime: "17:00" })}
        >
          Tambah jadwal
        </Button>
        <Button type="submit" size="lg" shape="pill" loading={isSubmitting} disabled={!isDirty}>
          Simpan jadwal
        </Button>
      </div>
    </form>
  );
}
