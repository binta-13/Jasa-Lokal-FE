"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useRef, useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useCreateReview } from "@/lib/api/review";
import { cn } from "@/lib/utils/cn";

import { describeReviewError, type ReviewError } from "./review-errors";
import { RATING_VALUES, ratingLabel } from "./rating";
import {
  COMMENT_MAX,
  reviewFormSchema,
  toCreateReviewInput,
  type ReviewFormInput,
  type ReviewFormValues,
} from "./review-schemas";

type VisibleError = Exclude<ReviewError, { kind: "silent" }>;

type ReviewFormProps = {
  orderId: string;
  /** Muat ulasan yang sudah ada; `true` bila ditemukan (form ini lalu diganti ulasannya). */
  onLoadReview: () => Promise<boolean>;
  /** Dipanggil setelah ulasan tersimpan atau ditemukan. */
  onDone: () => void;
};

export function ReviewForm({ orderId, onLoadReview, onDone }: ReviewFormProps) {
  const createReview = useCreateReview();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ReviewFormInput, unknown, ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    mode: "onTouched",
    defaultValues: { comment: "" },
  });
  const [rating, comment] = useWatch({ control, name: ["rating", "comment"] });

  const [error, setError] = useState<VisibleError | null>(null);
  const [busy, setBusy] = useState(false);
  // Ref, bukan `busy`: dua klik di tick yang sama sama-sama melihat state lama.
  const busyRef = useRef(false);

  const runOnce = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const loadReview = async (reason: Extract<ReviewError, { kind: "load" }>) => {
    if (!(await onLoadReview())) return setError(reason);
    onDone();
    // Yang tampil adalah ulasan lama, bukan isian barusan.
    if (reason.alreadyReviewed) toast({ variant: "info", title: "Pesanan ini sudah pernah diulas" });
    else toast({ variant: "success", title: "Ulasan terkirim" });
  };

  const onSubmit = (values: ReviewFormValues) =>
    runOnce(async () => {
      // Dikosongkan dulu agar error yang sama diumumkan lagi.
      setError(null);
      try {
        await createReview.mutateAsync(toCreateReviewInput(values, orderId));
      } catch (cause) {
        const result = describeReviewError(cause);
        if (result.kind === "load") await loadReview(result);
        else if (result.kind === "retry") setError(result);
        return;
      }
      onDone();
      toast({ variant: "success", title: "Ulasan terkirim" });
    });

  return (
    // noValidate: pesan error dari Zod, bukan bubble bawaan browser.
    <form noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-4.5">
      <StarInput selected={Number(rating ?? 0)} error={errors.rating?.message} field={register("rating")} />
      <Textarea
        label="Komentar (opsional)"
        shape="soft"
        helperText={`${comment.trim().length}/${COMMENT_MAX}`}
        error={errors.comment?.message}
        {...register("comment")}
      />
      {error && (
        <div role="alert" className="space-y-3 rounded-2xl border-2 border-destructive bg-background p-4">
          <p className="text-sm text-foreground">{error.message}</p>
          {error.kind === "load" && (
            <Button variant="outline" shape="pill" disabled={busy} onClick={() => void runOnce(() => loadReview(error))}>
              Muat ulasan
            </Button>
          )}
        </div>
      )}
      <Button type="submit" variant="secondary" size="lg" shape="pill" loading={busy} className="w-full sm:w-auto">
        Kirim ulasan
      </Button>
    </form>
  );
}

type StarInputProps = { selected: number; error?: string; field: UseFormRegisterReturn<"rating"> };

/** Radio native yang disembunyikan secara visual, jadi Tab dan tombol panah bekerja bawaan browser. */
function StarInput({ selected, error, field }: StarInputProps) {
  const messageId = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="font-bold text-foreground">
        Rating
        <span aria-hidden="true" className="text-destructive">
          {" "}
          *
        </span>
      </legend>
      <div className="-ml-1.5 flex">
        {RATING_VALUES.map((value) => (
          <label
            key={value}
            className="relative flex h-14 max-w-14 min-w-11 flex-1 cursor-pointer items-center justify-center rounded-xl has-focus-visible:ring-3 has-focus-visible:ring-foreground"
          >
            <input
              type="radio"
              value={value}
              required
              aria-describedby={error ? messageId : undefined}
              className="sr-only"
              {...field}
            />
            <Star filled={value <= selected} />
            <span className="sr-only">{ratingLabel(value)}</span>
          </label>
        ))}
      </div>
      {/* Pilihan sudah dibacakan radio, jadi teks ini hanya untuk pengguna yang melihat layar. */}
      <p id={messageId} aria-hidden={!error} className={cn("text-sm font-bold", error && "text-destructive")}>
        {error ?? (selected > 0 ? ratingLabel(selected) : "Belum dipilih")}
      </p>
    </fieldset>
  );
}

/** Terisi merah penuh, kosong putih bergaris tepi: tetap terbedakan dalam hitam putih. */
function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      strokeWidth="1.4"
      strokeLinejoin="round"
      className={cn("w-full max-w-11 stroke-foreground", filled ? "fill-primary" : "fill-background")}
    >
      <path d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6Z" />
    </svg>
  );
}
