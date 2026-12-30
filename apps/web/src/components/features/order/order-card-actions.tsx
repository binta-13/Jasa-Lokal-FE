"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { Button, type ButtonVariant } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useNotify } from "@/components/ui/use-notify";
import { useTransitionOrder, type Order, type OrderAction, type OrderRole } from "@/lib/api/order";
import { formatDateTime } from "@/lib/utils/format";

import { describeOrderActionError, STATUS_CHANGED } from "./order-action-errors";
import { getOrderActions } from "./order-actions";

type ConfirmAction = Extract<OrderAction, "REJECT" | "CANCEL">;

const LABELS: Record<OrderAction, string> = {
  ACCEPT: "Terima",
  REJECT: "Tolak",
  START: "Mulai",
  COMPLETE: "Selesaikan",
  CANCEL: "Batalkan",
};

const VARIANTS: Record<OrderAction, ButtonVariant> = {
  ACCEPT: "primary",
  REJECT: "outline",
  START: "secondary",
  COMPLETE: "success",
  CANCEL: "outline",
};

const SUCCESS_TITLES: Record<OrderAction, string> = {
  ACCEPT: "Pesanan diterima",
  REJECT: "Pesanan ditolak",
  START: "Pengerjaan dimulai",
  COMPLETE: "Pesanan selesai",
  CANCEL: "Pesanan dibatalkan",
};

const REFUND_NOTES: Record<OrderRole, string> = {
  customer: "Pembayaran Anda akan dikembalikan secara manual.",
  provider: "Pembayaran customer akan dikembalikan secara manual.",
};
// Hanya untuk teks refund; boleh tidaknya aksi tetap ditentukan getOrderActions.
const PAID_STATUSES: ReadonlySet<string> = new Set(["PAID", "ACCEPTED", "IN_PROGRESS"]);

const needsConfirm = (action: OrderAction): action is ConfirmAction => action === "REJECT" || action === "CANCEL";

/** Tombol aksi satu kartu pesanan. State per kartu, jadi kartu lain tetap bisa dipakai selama proses. */
export function OrderCardActions({
  order,
  as,
  titleRef,
  doneFocusRef,
  onBusyChange,
}: {
  order: Order;
  as: OrderRole;
  /** Judul kartu: tujuan fokus setelah aksi selesai, karena tombolnya hilang. */
  titleRef: RefObject<HTMLHeadingElement | null>;
  /** Pengganti judul kartu bila kartunya ikut hilang setelah aksi selesai. */
  doneFocusRef?: RefObject<HTMLElement | null>;
  /** `true` selama dialog terbuka atau aksi diproses. Harus stabil (useCallback). */
  onBusyChange?: (order: Order, busy: boolean) => void;
}) {
  const transition = useTransitionOrder();
  const notify = useNotify();
  const { toast } = useToast();
  const [pending, setPending] = useState<OrderAction | null>(null);
  // `action` dipertahankan setelah ditutup agar teks tidak berganti selama animasi penutupan.
  const [dialog, setDialog] = useState<{ action: ConfirmAction; open: boolean }>({ action: "CANCEL", open: false });
  const [dialogError, setDialogError] = useState<string>();
  // Ref, bukan `pending`: dua klik di tick yang sama sama-sama melihat state lama.
  const submittingRef = useRef(false);
  // Diisi hanya bila aksi selesai atau tidak berlaku lagi; null = fokus kembali ke pemicu.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const actions = getOrderActions(order.status, as);
  const orderName = `${order.serviceTitle}, ${formatDateTime(order.scheduledAt)}`;

  // Dilewati selama `pending`: cache diperbarui sebelum mutateAsync selesai, sehingga aksi sukses
  // milik sendiri akan terbaca sebagai perubahan dari pihak lain.
  const dialogOutdated = dialog.open && pending === null && !actions.includes(dialog.action);
  useEffect(() => {
    if (!dialogOutdated) return;
    returnFocusRef.current = (doneFocusRef ?? titleRef).current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reaksi atas data BE; fokus harus diatur sebelum dialog tertutup.
    setDialog((current) => ({ ...current, open: false }));
    toast({ variant: "error", title: STATUS_CHANGED.title, description: STATUS_CHANGED.message });
  }, [dialogOutdated, titleRef, doneFocusRef, toast]);

  // Modal sudah memindahkan fokus saat menutup, tetapi React bisa mengembalikannya ke elemen yang
  // terfokus sebelum commit. Efek ini berjalan sesudahnya, jadi judul pasti yang terakhir.
  useEffect(() => {
    if (!dialog.open) returnFocusRef.current?.focus();
  }, [dialog.open]);

  // Setelah efek fokus di atas: kartu baru boleh dilepas sesudah fokus pindah.
  const busy = dialog.open || pending !== null;
  useEffect(() => onBusyChange?.(order, busy), [order, busy, onBusyChange]);

  const closeDialog = () => setDialog((current) => ({ ...current, open: false }));

  const openDialog = (action: ConfirmAction) => {
    returnFocusRef.current = null;
    setDialogError(undefined);
    setDialog({ action, open: true });
  };

  /** Untuk aksi tanpa dialog. Tidak merebut fokus bila pengguna sudah pindah ke luar kartu. */
  const focusAfter = (target: HTMLElement | null) => {
    const focused = document.activeElement;
    const card = titleRef.current?.closest("li");
    if (!focused || focused === document.body || card?.contains(focused)) target?.focus();
  };

  const submit = async (action: OrderAction) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const confirmed = needsConfirm(action);
    setPending(action);
    setDialogError(undefined);
    const finish = (target = (doneFocusRef ?? titleRef).current) => {
      if (!confirmed) return focusAfter(target);
      returnFocusRef.current = target;
      closeDialog();
    };

    try {
      await transition.mutateAsync({ orderId: order.orderId, event: action });
      finish();
      notify.success(SUCCESS_TITLES[action], order.serviceTitle);
    } catch (error) {
      const result = describeOrderActionError(error);
      if (result.kind === "closed") {
        finish();
        toast({ variant: "error", title: result.title, description: result.message });
      } else if (result.kind === "retry" && confirmed) {
        // Inline, bukan toast: dialog masih terbuka (lihat Modal `error`).
        setDialogError(result.message);
      } else if (result.kind === "retry") {
        // Kartunya tetap ada untuk dicoba lagi.
        finish(titleRef.current);
        toast({ variant: "error", title: "Aksi gagal", description: result.message });
      }
    } finally {
      submittingRef.current = false;
      setPending(null);
    }
  };

  const confirmLabel = `${LABELS[dialog.action]} pesanan`;
  const description = [
    `${orderName}.`,
    "Tindakan ini tidak dapat diurungkan.",
    ...(PAID_STATUSES.has(order.status) ? [REFUND_NOTES[as]] : []),
  ].join(" ");

  return (
    <>
      {actions.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-2.5">
          {actions.map((action) => (
            <Button
              key={action}
              size="lg"
              shape="pill"
              variant={VARIANTS[action]}
              className="flex-1 md:flex-none"
              aria-label={`${LABELS[action]} pesanan ${orderName}`}
              loading={pending === action}
              disabled={pending !== null}
              onClick={() => (needsConfirm(action) ? openDialog(action) : void submit(action))}
            >
              {LABELS[action]}
            </Button>
          ))}
        </div>
      )}
      {/* Tetap ter-render walau aksi sudah kosong, agar penutupan dialog sempat mengatur fokus. */}
      <Modal
        open={dialog.open}
        onClose={closeDialog}
        dismissible={pending === null}
        error={dialogError}
        returnFocusRef={returnFocusRef}
        size="sm"
        title={`${confirmLabel}?`}
        description={description}
        footer={
          <>
            <Button variant="outline" onClick={closeDialog} disabled={pending !== null}>
              Kembali
            </Button>
            <Button variant="destructive" loading={pending !== null} onClick={() => void submit(dialog.action)}>
              {confirmLabel}
            </Button>
          </>
        }
      />
    </>
  );
}
