"use client";

import { useMemo } from "react";

import { errorMessage } from "@/lib/api/error-message";

import { useToast } from "./toast";

export type Notify = {
  success: (title: string, description?: string) => void;
  /** Deskripsi diambil dari `error`: pesan BE untuk ApiError, selain itu pesan umum. */
  error: (title: string, error?: unknown) => void;
};

/** Toast sukses/gagal yang seragam di atas `useToast`. */
export function useNotify(): Notify {
  const { toast } = useToast();

  return useMemo(
    () => ({
      success: (title, description) => {
        toast({ variant: "success", title, description });
      },
      error: (title, error) => {
        toast({ variant: "error", title, description: errorMessage(error) });
      },
    }),
    [toast],
  );
}
