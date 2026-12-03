"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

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
  size?: ModalSize;
  closeOnBackdropClick?: boolean;
  className?: string;
};

/**
 * Modal berbasis `<dialog>` native dengan `showModal()`: browser membuat konten
 * di luar modal inert (focus trap) dan menempatkannya di top layer.
 * Fokus awal ke elemen fokusable pertama (tombol tutup), kecuali ada `autoFocus`
 * di konten. Fokus dikembalikan ke elemen pemicu saat modal ditutup.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdropClick = true,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      if (returnFocusTo?.isConnected) returnFocusTo.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Esc: cegah browser menutup sendiri agar state tetap dipegang parent.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Chrome bisa menutup dialog tanpa event cancel (mis. Esc berulang).
      // Bila itu terjadi saat prop open masih true, sinkronkan lewat onClose.
      onClose={() => {
        if (open) onClose();
      }}
      // Dialog memenuhi layar; klik yang targetnya dialog itu sendiri berarti di luar panel.
      // pointerdown juga dicek agar drag-select dari dalam panel tidak menutup modal.
      onPointerDown={(event) => {
        pointerDownOnBackdropRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const isBackdropClick = pointerDownOnBackdropRef.current && event.target === event.currentTarget;
        pointerDownOnBackdropRef.current = false;
        if (closeOnBackdropClick && isBackdropClick) onClose();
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
          <Button variant="ghost" size="sm" aria-label="Tutup" onClick={onClose} className="-mt-1 -mr-2 shrink-0">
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
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
