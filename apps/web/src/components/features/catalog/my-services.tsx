"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { PageHeading } from "@/components/layout/page-heading";
import { Button, buttonClassName } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Modal } from "@/components/ui/modal";
import { PriceTag } from "@/components/ui/price-tag";
import type { SelectOption } from "@/components/ui/select";
import { useNotify } from "@/components/ui/use-notify";
import { useCategories, useDeleteService, useProviderServices, type CatalogService } from "@/lib/api/catalog";
import { errorMessage } from "@/lib/api/error-message";
import { useMyProvider } from "@/lib/api/provider";
import type { Category } from "@/lib/api/search-types";

import { ServiceFormModal } from "./service-form-modal";

type Dialog = { type: "create" } | { type: "edit"; service: CatalogService } | { type: "delete"; service: CatalogService };

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4 md:gap-5";

/** "Induk › Anak" agar sub-kategori dengan nama mirip bisa dibedakan. */
function toCategoryOptions(categories: Category[]): SelectOption[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return categories
    .map((category) => {
      const parent = category.parentId ? byId.get(category.parentId) : undefined;
      return { value: category.id, label: parent ? `${parent.name} › ${category.name}` : category.name };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "id"));
}

export function MyServices() {
  const provider = useMyProvider();
  const providerId = provider.data?.id;
  const services = useProviderServices(providerId);
  const categories = useCategories();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  // Diisi hanya saat tambah/hapus berhasil: tombol pemicunya (di empty state atau kartu yang
  // dihapus) akan hilang, jadi fokus dipindah ke "Tambah layanan". Saat batal tetap null,
  // sehingga fokus kembali ke pemicu.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openDialog = (next: Dialog) => {
    returnFocusRef.current = null;
    setDialog(next);
  };
  const focusAddButtonOnClose = () => {
    returnFocusRef.current = addButtonRef.current;
  };

  const categoryOptions = useMemo(() => toCategoryOptions(categories.data ?? []), [categories.data]);
  const categoryName = (id: string) => categoryOptions.find((option) => option.value === id)?.label ?? "-";

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <PageHeading title="Layanan Saya" description="Layanan yang Anda tawarkan ke customer." />
      {providerId && (
        <Button
          ref={addButtonRef}
          size="lg"
          shape="pill"
          className="w-full sm:w-auto"
          onClick={() => openDialog({ type: "create" })}
          disabled={!categories.isSuccess}
        >
          Tambah layanan
        </Button>
      )}
    </div>
  );

  let content;
  if (provider.isPending || (providerId && (services.isPending || categories.isPending))) {
    content = <CardsSkeleton count={4} gridClassName={GRID} />;
  } else if (provider.isError) {
    content = <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />;
  } else if (!providerId) {
    content = (
      <EmptyPanel
        title="Anda belum terdaftar sebagai provider"
        description="Daftar jadi provider dulu untuk mulai menawarkan layanan."
        action={
          <Link href="/dashboard/profil" className={buttonClassName({ size: "lg", shape: "pill" })}>
            Jadi provider
          </Link>
        }
      />
    );
  } else if (services.isError || categories.isError) {
    content = (
      <ErrorState
        error={services.error ?? categories.error}
        onRetry={() => void Promise.all([services.refetch(), categories.refetch()])}
      />
    );
  } else if (services.data?.length === 0) {
    content = (
      <EmptyPanel
        title="Belum ada layanan"
        description="Tambahkan layanan pertama Anda agar customer bisa menemukannya di pencarian."
        action={
          <Button size="lg" shape="pill" onClick={() => openDialog({ type: "create" })}>
            Tambah layanan
          </Button>
        }
      />
    );
  } else {
    content = (
      <ul className={GRID}>
        {services.data?.map((service) => (
          <li key={service.id} className="flex min-w-0 flex-col gap-3.5 rounded-3xl border-2 bg-background p-4 md:p-5.5">
            <PriceTag price={service.price} priceType={service.priceType} />
            <h2 className="text-xl leading-tight font-extrabold tracking-tight break-words">{service.title}</h2>
            <p className="line-clamp-3 text-sm break-words text-muted-foreground">{service.description}</p>
            <p className="text-sm font-bold break-words">{categoryName(service.categoryId)}</p>
            <div className="mt-auto flex gap-2.5">
              <Button
                size="lg"
                shape="pill"
                variant="outline"
                className="flex-1"
                onClick={() => openDialog({ type: "edit", service })}
              >
                Edit
              </Button>
              <Button
                size="lg"
                shape="pill"
                variant="outline"
                className="flex-1"
                onClick={() => openDialog({ type: "delete", service })}
              >
                <span className="text-destructive">Hapus</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      {content}
      {providerId && (
        <ServiceFormModal
          // key: form direset bersih setiap kali modal dibuka untuk layanan berbeda.
          key={dialog?.type === "edit" ? dialog.service.id : "create"}
          open={dialog?.type === "create" || dialog?.type === "edit"}
          onClose={() => setDialog(null)}
          providerId={providerId}
          categoryOptions={categoryOptions}
          service={dialog?.type === "edit" ? dialog.service : undefined}
          returnFocusRef={returnFocusRef}
          // Edit: kartu dan tombol Edit-nya tetap ada, fokus kembali ke sana.
          onSaved={dialog?.type === "create" ? focusAddButtonOnClose : undefined}
        />
      )}
      <DeleteServiceModal
        service={dialog?.type === "delete" ? dialog.service : undefined}
        onClose={() => setDialog(null)}
        onDeleted={focusAddButtonOnClose}
        returnFocusRef={returnFocusRef}
      />
    </div>
  );
}

function EmptyPanel({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-3xl bg-sky p-6 text-sky-foreground md:p-10">
      <p className="text-xl font-extrabold tracking-tight">{title}</p>
      <p className="text-muted-foreground">{description}</p>
      <div className="pt-3">{action}</div>
    </div>
  );
}

function DeleteServiceModal({
  service,
  onClose,
  onDeleted,
  returnFocusRef,
}: {
  service?: CatalogService;
  onClose: () => void;
  /** Dipanggil setelah hapus berhasil, sebelum modal ditutup. */
  onDeleted: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const deleteMutation = useDeleteService();
  const notify = useNotify();
  const [deleteError, setDeleteError] = useState<string>();

  const close = () => {
    setDeleteError(undefined);
    onClose();
  };

  const onConfirm = async () => {
    if (!service) return;
    setDeleteError(undefined);
    try {
      await deleteMutation.mutateAsync(service.id);
      notify.success("Layanan dihapus");
      onDeleted();
      close();
    } catch (error) {
      // Inline, bukan toast: modal masih terbuka (lihat Modal `error`).
      setDeleteError(`Gagal menghapus layanan. ${errorMessage(error)}`);
    }
  };

  return (
    <Modal
      open={Boolean(service)}
      onClose={close}
      error={deleteError}
      returnFocusRef={returnFocusRef}
      size="sm"
      title="Hapus layanan?"
      description={service ? `"${service.title}" tidak akan tampil lagi di pencarian.` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={deleteMutation.isPending}>
            Batal
          </Button>
          <Button variant="destructive" loading={deleteMutation.isPending} onClick={onConfirm}>
            Hapus
          </Button>
        </>
      }
    />
  );
}
