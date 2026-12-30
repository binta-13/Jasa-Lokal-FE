import { useId } from "react";

import { cn } from "@/lib/utils/cn";

// Kerangka warung, dipakai kartu provider dan skeleton-nya agar ukurannya selalu sama.
/** Panel berwarna di bawah atap; pt menyisakan ruang untuk atap yang menumpang. */
export const STALL_PANEL = "flex min-h-32 items-end justify-between gap-3 px-5 pt-10 pb-1.5 md:min-h-37";
export const STALL_BODY = "flex flex-1 flex-col gap-2.5 rounded-b-3xl border-2 border-t-0 p-5";

const scallops = (...columns: number[]) => columns.map((x) => `M${x} 0h40v34a20 20 0 0 1-40 0Z`).join("");
const RED = scallops(0, 80, 160, 240, 320, 400);
const WHITE = scallops(40, 120, 200, 280, 360);

/** Atap warung bergaris, sedikit lebih lebar dari kartunya. */
export function Awning({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 56"
      className={cn("relative z-10 -mx-2.5 -mb-8 block w-[calc(100%+1.25rem)] drop-shadow-md", className)}
    >
      <path d={RED} className="fill-primary" />
      <path d={WHITE} className="fill-background" />
    </svg>
  );
}

/** Atap selebar papan. Garisnya berulang dari tengah, jadi lebarnya tetap dan potongan kiri-kanan sama. */
export function WideAwning({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={cn("block h-15 w-full drop-shadow-md", className)}>
      <pattern id={id} x="50%" width="80" height="60" patternUnits="userSpaceOnUse" patternTransform="translate(-20)">
        <path d="M0 0h40v40a20 20 0 0 1-40 0Z" className="fill-primary" />
        <path d="M40 0h40v40a20 20 0 0 1-40 0Z" className="fill-background" />
      </pattern>
      <rect width="100%" height="60" fill={`url(#${id})`} />
    </svg>
  );
}
