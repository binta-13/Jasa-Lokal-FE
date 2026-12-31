"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils/cn";

import { Button } from "./button";

export type ToastVariant = "info" | "success" | "warning" | "error";

export type ToastOptions = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /**
   * Milidetik sebelum toast hilang sendiri. `Infinity` = tidak auto-dismiss.
   * Default: 5 detik, kecuali `error` yang tetap tampil sampai ditutup (WCAG 2.2.1).
   */
  duration?: number;
};

type ToastItem = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
};

type ToastContextValue = {
  /** Menampilkan toast dan mengembalikan id-nya. */
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
};

const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 5000;
/** Ruang untuk potongan kartu sebelumnya (px), tanda bahwa tumpukan bisa digulir. */
const STACK_PEEK = 32;

/**
 * Tampilkan toast baru walau tumpukannya penuh. Hanya tumpukan yang digulir: scrollIntoView bisa
 * ikut menggulir halaman.
 */
function revealInStack(card: HTMLElement) {
  const stack = card.closest("[data-toast-stack]");
  if (!stack) return;
  stack.scrollTop = card.offsetTop - STACK_PEEK;
  // Tepi atas jatuh di sela kartu: mundur sedikit. Kartu baru tetap utuh karena padding bawah (pb-14)
  // adalah STACK_PEEK ditambah bagian yang memudar.
  const top = stack.scrollTop;
  const cut = [...stack.querySelectorAll("li")].some(
    (item) => item.offsetTop + 12 <= top && item.offsetTop + item.offsetHeight >= top + 16,
  );
  if (!cut) stack.scrollTop = top - STACK_PEEK;
}

const variantClasses: Record<ToastVariant, string> = {
  info: "border-l-foreground", // bukan merah: primary kini merah dan mudah terbaca sebagai error
  success: "border-l-success",
  warning: "border-l-warning",
  error: "border-l-destructive",
};

const isUrgent = (variant: ToastVariant) => variant === "warning" || variant === "error";

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      variant = "info",
      duration = variant === "error" ? Infinity : DEFAULT_DURATION,
    }: ToastOptions) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;
      const item: ToastItem = { id, title, description, variant, duration };
      setToasts((current) =>
        [
          // Toast identik digabung: yang lama diganti, bukan ditumpuk. Toast baru tetap
          // dimasukkan ulang agar screen reader mengumumkannya lagi (mis. simpan gagal dua kali).
          ...current.filter(
            (other) => !(other.variant === variant && other.title === title && other.description === description),
          ),
          item,
          // Lebih dari batas: toast terlama dibuang, bukan diantre.
        ].slice(-MAX_VISIBLE),
      );
      return id;
    },
    [],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Kedua region selalu ter-render: screen reader hanya mengumumkan perubahan
          di region live yang sudah ada sebelumnya. */}
      <div
        data-toast-stack
        className={cn(
          "pointer-events-none fixed inset-x-0 flex flex-col gap-2 p-4",
          // HP: di bawah header, dan di belakangnya (z-40) agar menu yang terbuka tidak tertutup.
          "max-sm:top-[calc(var(--toast-top)+env(safe-area-inset-top))] max-sm:z-30 max-sm:pt-2 max-sm:pb-14",
          // 9rem terbawah dibiarkan kosong untuk tautan di bawah form. Tepi bawah yang memudar hanya
          // mengenai padding, kecuali masih ada kartu di bawahnya.
          "max-sm:max-h-[calc(100dvh-var(--toast-top)-9rem)] max-sm:overflow-y-auto max-sm:mask-b-from-[calc(100%-1.5rem)]",
          "sm:bottom-0 sm:left-auto sm:z-50 sm:w-96",
        )}
      >
        <ToastRegion
          role="alert"
          live="assertive"
          label="Notifikasi penting"
          toasts={toasts.filter((item) => isUrgent(item.variant))}
          onDismiss={dismiss}
        />
        <ToastRegion
          role="status"
          live="polite"
          label="Notifikasi"
          toasts={toasts.filter((item) => !isUrgent(item.variant))}
          onDismiss={dismiss}
        />
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast harus dipakai di dalam <ToastProvider>.");
  }
  return context;
}

function ToastRegion({
  role,
  live,
  label,
  toasts,
  onDismiss,
}: {
  role: "status" | "alert";
  live: "polite" | "assertive";
  label: string;
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div role={role} aria-live={live} aria-label={label}>
      <ol className="flex flex-col gap-2">
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={onDismiss} />
        ))}
      </ol>
    </div>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remainingRef = useRef(item.duration);
  const paused = hovered || focused;
  const cardRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (cardRef.current) revealInStack(cardRef.current);
  }, []);

  // Timer berjalan hanya saat tidak dijeda; sisa waktu disimpan saat dijeda.
  useEffect(() => {
    if (paused || !Number.isFinite(remainingRef.current)) return;

    const startedAt = Date.now();
    const timer = window.setTimeout(() => onDismiss(item.id), remainingRef.current);
    return () => {
      window.clearTimeout(timer);
      remainingRef.current -= Date.now() - startedAt;
    };
  }, [paused, item.id, onDismiss]);

  return (
    <li
      ref={cardRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-l-4 bg-background p-4 text-foreground shadow-lg",
        "transition-[opacity,translate] duration-200 starting:-translate-y-2 starting:opacity-0 sm:starting:translate-y-2 motion-reduce:transition-none",
        variantClasses[item.variant],
      )}
    >
      <div className="min-w-0 flex-1 space-y-1 wrap-anywhere">
        <p className="text-sm font-semibold">{item.title}</p>
        {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Tutup notifikasi"
        onClick={() => onDismiss(item.id)}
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
    </li>
  );
}
