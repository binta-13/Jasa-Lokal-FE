"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState } from "react";
import { useController, useForm } from "react-hook-form";

import { toCategoryOptions } from "@/components/features/catalog/category-options";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import type { SelectOption } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotify } from "@/components/ui/use-notify";
import { useCategories } from "@/lib/api/catalog";
import { ApiError } from "@/lib/api/client";
import {
  MAX_PROVIDER_CATEGORIES,
  providerCategoriesInputSchema,
  useReplaceProviderCategories,
  type ProviderCategoriesInput,
} from "@/lib/api/provider";
import type { ProviderCategory } from "@/lib/api/provider-directory";
import type { Category } from "@/lib/api/search-types";
import { cn } from "@/lib/utils/cn";

type CategoryFormProps = {
  saved: ProviderCategory[];
  /** Id yang sedang dipilih, untuk pratinjau; fungsinya harus stabil antar-render. */
  onDraftChange: (categoryIds: string[]) => void;
};

/** Kategori jasa provider. Disimpan sekaligus: BE mengganti seluruh kategori lama. */
export function CategoryForm({ saved, onDraftChange }: CategoryFormProps) {
  const categories = useCategories();

  if (categories.isPending) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Memuat…</span>
        <Skeleton className="h-28" />
      </div>
    );
  }
  // Tanpa daftar lengkap, menyimpan bisa menghapus kategori yang tidak terlihat.
  if (!categories.data) {
    return (
      <ErrorState
        title="Gagal memuat daftar kategori"
        error={categories.error}
        onRetry={() => void categories.refetch()}
      />
    );
  }
  return (
    <Fields
      saved={saved}
      catalog={categories.data}
      onDraftChange={onDraftChange}
      onStaleCatalog={() => void categories.refetch()}
    />
  );
}

type FieldsProps = CategoryFormProps & { catalog: Category[]; onStaleCatalog: () => void };

function Fields({ saved, catalog, onDraftChange, onStaleCatalog }: FieldsProps) {
  const notify = useNotify();
  const replaceMutation = useReplaceProviderCategories();
  const hintId = useId();
  // Ref, bukan `isSubmitting`: dua klik di tick yang sama sama-sama melihat state lama.
  const submittingRef = useRef(false);
  // Pilihan yang dibuat di sini, agar tetap terlihat bila kemudian hilang dari katalog.
  const [picked, setPicked] = useState<SelectOption[]>([]);
  const { control, handleSubmit, formState } = useForm<ProviderCategoriesInput>({
    resolver: zodResolver(providerCategoriesInputSchema),
    // Diurutkan agar memilih lalu melepas kategori yang sama tidak dianggap perubahan.
    values: { categoryIds: saved.map(({ id }) => id).sort() },
  });
  const { field, fieldState } = useController({ control, name: "categoryIds" });

  // String agar effect hanya jalan saat isinya berubah, bukan saat array-nya dibuat ulang.
  const draftKey = field.value.join();
  useEffect(() => onDraftChange(draftKey ? draftKey.split(",") : []), [draftKey, onDraftChange]);

  const options = toCategoryOptions(catalog);
  const inCatalog = new Set(options.map(({ value }) => value));
  const missing = new Map(
    [...picked, ...saved.map(({ id, name }) => ({ value: id, label: name }))]
      .filter(({ value }) => !inCatalog.has(value))
      .map((option) => [option.value, option]),
  );
  const selected = new Set(field.value);
  const full = selected.size >= MAX_PROVIDER_CATEGORIES;
  const missingSelected = [...missing.keys()].some((id) => selected.has(id));

  const toggle = (option: SelectOption, checked: boolean) => {
    if (checked) setPicked((current) => [...current, option]);
    const others = field.value.filter((id) => id !== option.value);
    field.onChange(checked ? [...others, option.value].sort() : others);
  };

  const onSubmit = async (values: ProviderCategoriesInput) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await replaceMutation.mutateAsync(values);
      setPicked([]);
      notify.success("Kategori disimpan");
    } catch (error) {
      // Katalog di layar sudah usang: muat ulang agar kategori yang hilang ditandai.
      if (error instanceof ApiError && error.code === "CATEGORY_NOT_FOUND") onStaleCatalog();
      notify.error("Gagal menyimpan kategori", error);
    } finally {
      submittingRef.current = false;
    }
  };

  if (options.length + missing.size === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada kategori yang bisa dipilih.</p>;
  }

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-4">
      <fieldset aria-describedby={hintId} className="min-w-0">
        <legend className="sr-only">Kategori jasa</legend>
        <div className="flex flex-wrap gap-2">
          {[...options, ...missing.values()].map((option, index) => (
            <CategoryChip
              key={option.value}
              ref={index === 0 ? field.ref : undefined}
              label={missing.has(option.value) ? `${option.label} (tidak tersedia)` : option.label}
              checked={selected.has(option.value)}
              disabled={full && !selected.has(option.value)}
              onChange={(checked) => toggle(option, checked)}
            />
          ))}
        </div>
      </fieldset>
      <div id={hintId} role="status" className="space-y-1 text-sm text-muted-foreground">
        <p>
          {selected.size} dari {MAX_PROVIDER_CATEGORIES} kategori dipilih.
          {full && " Lepas salah satu untuk memilih yang lain."}
        </p>
        {missingSelected && <p>Kategori bertanda “tidak tersedia” sudah dihapus dari katalog. Lepas dulu sebelum menyimpan.</p>}
      </div>
      {fieldState.error && (
        <p role="alert" className="text-sm text-destructive">
          {fieldState.error.message ?? "Kategori tidak valid."}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        shape="pill"
        className="w-full sm:w-auto"
        loading={formState.isSubmitting}
        disabled={!formState.isDirty}
      >
        Simpan kategori
      </Button>
    </form>
  );
}

type CategoryChipProps = {
  ref?: React.Ref<HTMLInputElement>;
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
};

/** Checkbox asli yang disembunyikan secara visual; label menjadi chip-nya. */
function CategoryChip({ ref, label, checked, disabled, onChange }: CategoryChipProps) {
  return (
    <label
      className={cn(
        "relative inline-flex min-h-12 max-w-full items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-bold wrap-anywhere",
        "outline-offset-2 outline-ring has-focus-visible:outline-2",
        checked && "cursor-pointer border-secondary bg-secondary text-secondary-foreground",
        !checked && !disabled && "cursor-pointer border-input bg-background hover:bg-accent",
        disabled && "cursor-not-allowed border-border bg-muted text-muted-foreground",
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {checked && <span aria-hidden="true">✓</span>}
      {label}
    </label>
  );
}
