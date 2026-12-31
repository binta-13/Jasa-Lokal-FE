"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { PageHeading } from "@/components/layout/page-heading";
import { Button, buttonClassName } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Modal } from "@/components/ui/modal";
import { useNotify } from "@/components/ui/use-notify";
import { useCategories, useMyServices, type CatalogService } from "@/lib/api/catalog";
import { errorMessage } from "@/lib/api/error-message";
import { useMyProvider, type VerificationStatus } from "@/lib/api/provider";

import { toCategoryOptions } from "./category-options";
import { ServiceCard } from "./service-card";
import { ServiceFormModal } from "./service-form-modal";
import { useActiveToggle } from "./use-active-toggle";

type Dialog = { type: "create" } | { type: "edit"; service: CatalogService } | { type: "deactivate"; service: CatalogService };

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4 md:gap-5";

/** BE menolak layanan baru sebelum provider VERIFIED. Mengubah layanan lama tetap boleh. */
const ADD_BLOCKED: Record<VerificationStatus, string | null> = {
  PENDING: "Profil Anda sedang ditinjau admin. Layanan baru bisa ditambah setelah profil terverifikasi.",
  REJECTED: "Pendaftaran provider Anda ditolak admin, jadi layanan baru tidak bisa ditambah.",
  VERIFIED: null,
};

export function MyServices() {
  const provider = useMyProvider();
  const providerId = provider.data?.id;
  const services = useMyServices({ enabled: Boolean(providerId) });
  const categories = useCategories();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  // Diisi hanya bila tombol pemicunya akan hilang: ke "Tambah layanan" setelah menambah dari empty
  // state, atau ke judul kartu yang pindah bagian. Saat batal tetap null, sehingga fokus kembali ke pemicu.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const movingIdRef = useRef<string | null>(null);
  const blockedId = useId();
  // Hanya dari status yang berhasil dimuat: data lama setelah gagal memuat belum tentu benar.
  const blocked = provider.isSuccess && provider.data ? ADD_BLOCKED[provider.data.verificationStatus] : null;

  const openDialog = (next: Dialog) => {
    returnFocusRef.current = null;
    setDialog(next);
  };
  const focusAddButtonOnClose = () => {
    returnFocusRef.current = addButtonRef.current;
  };
  const closeForm = () => {
    // Status berubah selagi form terbuka: tombol pemicu di empty state sudah hilang.
    if (dialog?.type === "create" && blocked) focusAddButtonOnClose();
    setDialog(null);
  };
  const focusMovedCard = (title: HTMLElement) => {
    // Modal konfirmasi masih terbuka: Modal yang memindahkan fokus saat ditutup.
    if (dialog) returnFocusRef.current = title;
    else title.focus();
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
          // aria-disabled, bukan disabled: tetap bisa difokus agar alasannya terbaca screen reader.
          aria-disabled={blocked ? true : undefined}
          aria-describedby={blocked ? blockedId : undefined}
          className="w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:w-auto"
          onClick={() => {
            if (!blocked) openDialog({ type: "create" });
          }}
          disabled={!provider.isSuccess || !categories.isSuccess}
        >
          Tambah layanan
        </Button>
      )}
      {blocked && (
        <p id={blockedId} className="w-full rounded-2xl bg-sky px-5 py-4 font-medium text-sky-foreground">
          {blocked}
        </p>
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
  } else if (services.isError || categories.isError || !services.data) {
    content = (
      <ErrorState
        error={services.error ?? categories.error}
        onRetry={() => void Promise.all([services.refetch(), categories.refetch()])}
      />
    );
  } else if (services.data.length === 0) {
    content = (
      <EmptyPanel
        title="Belum ada layanan"
        description={
          blocked
            ? "Layanan yang Anda tambahkan akan tampil di sini."
            : "Tambahkan layanan pertama Anda agar customer bisa menemukannya di pencarian."
        }
        action={
          !blocked && (
            <Button size="lg" shape="pill" onClick={() => openDialog({ type: "create" })}>
              Tambah layanan
            </Button>
          )
        }
      />
    );
  } else {
    const active = services.data.filter((service) => service.isActive);
    const inactive = services.data.filter((service) => !service.isActive);
    const listProps = { categoryName, movingIdRef, onMoved: focusMovedCard, onOpen: openDialog };
    content = (
      <div className="space-y-10">
        <Section title={`Aktif (${active.length})`}>
          {active.length > 0 ? (
            <ServiceList services={active} {...listProps} />
          ) : (
            <EmptyPanel
              title="Semua layanan Anda nonaktif"
              description="Customer tidak bisa menemukan atau memesannya. Aktifkan lagi dari bagian Nonaktif di bawah."
            />
          )}
        </Section>
        {inactive.length > 0 && (
          <Section title={`Nonaktif (${inactive.length})`}>
            <ServiceList services={inactive} {...listProps} />
          </Section>
        )}
      </div>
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
          onClose={closeForm}
          providerId={providerId}
          categoryOptions={categoryOptions}
          service={dialog?.type === "edit" ? dialog.service : undefined}
          returnFocusRef={returnFocusRef}
          // Edit: kartu dan tombol Edit-nya tetap ada, fokus kembali ke sana.
          onSaved={dialog?.type === "create" ? focusAddButtonOnClose : undefined}
        />
      )}
      <DeactivateServiceModal
        service={dialog?.type === "deactivate" ? dialog.service : undefined}
        onClose={() => setDialog(null)}
        movingIdRef={movingIdRef}
        returnFocusRef={returnFocusRef}
      />
    </div>
  );
}

type ServiceListProps = {
  services: CatalogService[];
  categoryName: (id: string) => string;
  movingIdRef: RefObject<string | null>;
  onMoved: (title: HTMLElement) => void;
  onOpen: (dialog: Dialog) => void;
};

function ServiceList({ services, categoryName, onOpen, ...moving }: ServiceListProps) {
  return (
    <ul className={GRID}>
      {services.map((service) => (
        <ServiceCard
          key={service.id}
          service={service}
          categoryName={categoryName(service.categoryId)}
          onEdit={() => onOpen({ type: "edit", service })}
          onDeactivate={() => onOpen({ type: "deactivate", service })}
          {...moving}
        />
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-2xl leading-tight font-extrabold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

function EmptyPanel({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-3xl bg-sky p-6 text-sky-foreground md:p-10">
      <p className="text-xl font-extrabold tracking-tight">{title}</p>
      <p className="text-muted-foreground">{description}</p>
      {action && <div className="pt-3">{action}</div>}
    </div>
  );
}

function DeactivateServiceModal({
  service,
  onClose,
  movingIdRef,
  returnFocusRef,
}: {
  service?: CatalogService;
  onClose: () => void;
  /** Lihat `movingIdRef` di ServiceCard. */
  movingIdRef: RefObject<string | null>;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const { run, isPending, buttonRef } = useActiveToggle();
  const notify = useNotify();
  const [submitError, setSubmitError] = useState<string>();

  const close = () => {
    setSubmitError(undefined);
    onClose();
  };

  const onConfirm = () => {
    if (!service) return;
    setSubmitError(undefined);
    movingIdRef.current = service.id;
    void run(
      { id: service.id, isActive: false },
      () => {
        notify.success("Layanan dinonaktifkan");
        close();
      },
      (error) => {
        movingIdRef.current = null;
        // Inline, bukan toast: modal masih terbuka (lihat Modal `error`).
        setSubmitError(`Gagal menonaktifkan layanan. ${errorMessage(error)}`);
      },
    );
  };

  return (
    <Modal
      open={Boolean(service)}
      onClose={close}
      // Ditutup di tengah proses, fokus tidak bisa mengikuti kartu yang pindah.
      dismissible={!isPending}
      error={submitError}
      returnFocusRef={returnFocusRef}
      size="sm"
      title="Nonaktifkan layanan?"
      description={
        service
          ? `"${service.title}" tidak bisa ditemukan atau dipesan customer. Pesanan yang sudah ada tidak ikut dibatalkan, dan Anda bisa mengaktifkannya lagi kapan saja.`
          : undefined
      }
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={isPending}>
            Batal
          </Button>
          <Button ref={buttonRef} variant="destructive" loading={isPending} onClick={onConfirm}>
            Nonaktifkan
          </Button>
        </>
      }
    />
  );
}
