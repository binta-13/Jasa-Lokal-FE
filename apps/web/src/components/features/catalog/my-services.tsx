"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type RefObject } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Modal } from "@/components/ui/modal";
import type { SelectOption } from "@/components/ui/select";
import { useNotify } from "@/components/ui/use-notify";
import { useCategories, useDeleteService, useProviderServices, type CatalogService } from "@/lib/api/catalog";
import { errorMessage } from "@/lib/api/error-message";
import { useMyProvider } from "@/lib/api/provider";
import type { Category } from "@/lib/api/search-types";
import { formatRupiah } from "@/lib/utils/format";

import { ServiceFormModal } from "./service-form-modal";

type Dialog = { type: "create" } | { type: "edit"; service: CatalogService } | { type: "delete"; service: CatalogService };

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
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">Layanan Saya</h1>
        <p className="text-sm text-muted-foreground">Layanan yang Anda tawarkan ke customer.</p>
      </div>
      {providerId && (
        <Button ref={addButtonRef} onClick={() => openDialog({ type: "create" })} disabled={!categories.isSuccess}>
          Tambah layanan
        </Button>
      )}
    </div>
  );

  let content;
  if (provider.isPending || (providerId && (services.isPending || categories.isPending))) {
    content = <CardsSkeleton count={4} />;
  } else if (provider.isError) {
    content = <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />;
  } else if (!providerId) {
    content = (
      <EmptyState
        title="Anda belum terdaftar sebagai provider"
        description="Daftar jadi provider dulu untuk mulai menawarkan layanan."
        action={
          <Link href="/dashboard/profil" className={buttonClassName({ size: "sm" })}>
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
      <EmptyState
        title="Belum ada layanan"
        description="Tambahkan layanan pertama Anda agar customer bisa menemukannya di pencarian."
        action={
          <Button size="sm" onClick={() => openDialog({ type: "create" })}>
            Tambah layanan
          </Button>
        }
      />
    );
  } else {
    content = (
      <ul className="grid gap-4 md:grid-cols-2">
        {services.data?.map((service) => (
          <Card as="li" key={service.id} className="flex flex-col">
            <CardHeader>
              <CardTitle as="h2">{service.title}</CardTitle>
              <CardDescription>{categoryName(service.categoryId)}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-2">
              <p className="line-clamp-3 text-sm text-muted-foreground">{service.description}</p>
              <p className="font-semibold text-foreground">
                {formatRupiah(service.price)}
                {service.priceType === "HOURLY" && <span className="text-sm font-normal text-muted-foreground"> / jam</span>}
              </p>
            </CardContent>
            <CardFooter className="gap-2">
              <Button size="sm" variant="outline" onClick={() => openDialog({ type: "edit", service })}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => openDialog({ type: "delete", service })}>
                Hapus
              </Button>
            </CardFooter>
          </Card>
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
