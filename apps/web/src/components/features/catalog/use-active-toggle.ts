import { useEffect, useRef } from "react";

import { useSetServiceActive, type SetServiceActiveInput } from "@/lib/api/catalog";

/** Aktifkan atau nonaktifkan satu layanan: sekali kirim per klik, dan fokus tidak hilang saat gagal. */
export function useActiveToggle() {
  const { mutateAsync, isPending, isError } = useSetServiceActive();
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Ref, bukan `isPending`: dua klik di tick yang sama sama-sama melihat state lama.
  const busyRef = useRef(false);

  // Tombol yang memuat berstatus disabled, dan browser melepas fokus darinya.
  useEffect(() => {
    if (isError && document.activeElement === document.body) buttonRef.current?.focus();
  }, [isError]);

  const run = async (input: SetServiceActiveInput, onDone: () => void, onError: (error: unknown) => void) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await mutateAsync(input);
      onDone();
    } catch (error) {
      onError(error);
    } finally {
      busyRef.current = false;
    }
  };

  return { run, isPending, buttonRef };
}
