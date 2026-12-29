"use client";

import { useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

import { cn } from "@/lib/utils/cn";

import { Button } from "./button";

export type ModalSize = "sm" | "md" | "lg";

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
};

export type ModalProps = {
  open: boolean;
  /** Dipanggil saat Esc, tombol tutup, atau klik backdrop. Komponen ini controlled. */
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  /**
   * Pesan error (mis. simpan gagal), tampil sebagai `role="alert"` di atas footer, di luar area
   * scroll. Jangan pakai toast untuk ini: selama modal terbuka, region toast di luar `<dialog>`
   * inert (tidak diumumkan) dan tertutup backdrop.
   */
  error?: string;
  /**
   * Bila `current` terisi saat modal ditutup, fokus pindah ke sana, bukan ke pemicu. Isi hanya bila
   * pemicu akan hilang (mis. tombol Hapus pada item yang baru dihapus); biarkan null untuk batal.
   */
  returnFocusRef?: RefObject<HTMLElement | null>;
  size?: ModalSize;
  closeOnBackdropClick?: boolean;
  /** `false` mengunci modal (Esc, tombol tutup, backdrop), mis. selama aksi diproses. Default `true`. */
  dismissible?: boolean;
  className?: string;
};

/**
 * Modal berbasis `<dialog>` native dengan `showModal()`: browser membuat konten
 * di luar modal inert (focus trap) dan menempatkannya di top layer.
 * Fokus awal ke elemen fokusable pertama (tombol tutup), kecuali ada `autoFocus`
 * di konten. Saat ditutup, fokus kembali ke elemen pemicu, kecuali `returnFocusRef` terisi.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  error,
  returnFocusRef,
  size = "md",
  closeOnBackdropClick = true,
  dismissible = true,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  // Layout effect: dialog tertutup di commit yang sama dengan state penutupnya, sehingga toast
  // yang dipicu bersamaan (mis. "Layanan disimpan") masuk saat halaman sudah tidak inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Ref yang berlaku saat modal dibuka. `.current`-nya sengaja dibaca saat menutup: tujuan
    // fokus harus elemen yang masih ada di halaman pada saat itu.
    const fallbackRef = returnFocusRef;
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      // Pemicu tidak bisa dicek di sini: daftar yang memuatnya sering baru di-render ulang
      // setelah modal tertutup. Jadi pemanggil yang memutuskan lewat isi returnFocusRef.
      const fallback = fallbackRef?.current;
      const target = fallback?.isConnected ? fallback : opener;
      if (target?.isConnected) target.focus();
    };
    // Mengganti returnFocusRef tidak boleh menutup lalu membuka ulang dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Esc: cegah browser menutup sendiri agar state tetap dipegang parent.
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      // Chrome bisa menutup dialog tanpa event cancel (mis. Esc berulang).
      // Bila itu terjadi saat prop open masih true, sinkronkan lewat onClose, atau buka lagi
      // bila modal sedang dikunci.
      onClose={(event) => {
        const dialog = event.currentTarget;
        // Event `close` datang asinkron. Bila dialog sudah terbuka lagi (Strict Mode menjalankan
        // effect dua kali: buka, tutup, buka), event ini basi dan tidak boleh menutup modal.
        if (!open || dialog.open) return;
        if (dismissible) onClose();
        else if (dialog.isConnected) dialog.showModal();
      }}
      // Dialog memenuhi layar; klik yang targetnya dialog itu sendiri berarti di luar panel.
      // pointerdown juga dicek agar drag-select dari dalam panel tidak menutup modal.
      onPointerDown={(event) => {
        pointerDownOnBackdropRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const isBackdropClick = pointerDownOnBackdropRef.current && event.target === event.currentTarget;
        pointerDownOnBackdropRef.current = false;
        if (dismissible && closeOnBackdropClick && isBackdropClick) onClose();
      }}
      className={cn(
        "group fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 open:flex",
        "opacity-0 open:opacity-100 starting:open:opacity-0",
        "transition-[opacity,display,overlay] transition-discrete duration-200 motion-reduce:transition-none",
        "backdrop:bg-foreground/50 backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
        "motion-reduce:backdrop:transition-none",
      )}
    >
      <div
        className={cn(
          "flex max-h-full w-full flex-col rounded-lg bg-background text-foreground shadow-lg",
          "scale-95 group-open:scale-100 starting:group-open:scale-95",
          "transition-transform duration-200 motion-reduce:transition-none",
          sizeClasses[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-4 pt-4 sm:px-6 sm:pt-6">
          <div className="space-y-1.5">
            <h2 id={titleId} className="text-lg leading-tight font-semibold">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Tutup"
            disabled={!dismissible}
            onClick={onClose}
            className="-mt-1 -mr-2 shrink-0"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </Button>
        </div>
        <div className="overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
        {error && (
          <p role="alert" className="px-4 pb-3 text-sm text-destructive sm:px-6">
            {error}
          </p>
        )}
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
