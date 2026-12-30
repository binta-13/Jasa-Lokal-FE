import type { ReactNode } from "react";

import { WideAwning } from "@/components/features/stall/stall";
import { cn } from "@/lib/utils/cn";

/** Judul bagian di halaman profil dan detail layanan. */
export const SECTION_TITLE = "text-2xl leading-tight font-extrabold tracking-tight md:text-4xl";
/** Lebar dan jarak isi di bawah papan depan atau latar langit. */
export const PROFILE_BODY = "mx-auto max-w-6xl space-y-10 px-4 pt-7 pb-14 sm:px-6 md:space-y-16 md:pt-14 md:pb-24";

/** Papan depan warung di atas latar langit, dipakai profil dan skeleton-nya. Di HP selebar layar. */
export function ProviderFront({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <div className="bg-sky pt-3 md:pt-7">
      <div className="mx-auto max-w-6xl md:px-6">
        <WideAwning className="relative z-10 -mb-8" />
        <div
          className={cn(
            "flex flex-col gap-4 px-4 pt-15 pb-6 sm:px-6 md:flex-row md:items-end md:gap-11 md:px-12 md:pt-20 md:pb-11",
            tone,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
