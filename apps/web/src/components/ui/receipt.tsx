import type { ReactNode } from "react";

const ZIGZAG = `M0 0H400${"l-10 14l-10-14".repeat(20)}Z`;

/** Kertas struk putih dengan tepi bawah sobek. */
export function Receipt({ children }: { children: ReactNode }) {
  return (
    <div className="drop-shadow-[0_18px_22px_rgb(12_74_110/0.22)]">
      <div className="space-y-4.5 rounded-t-3xl bg-background p-5 text-foreground md:p-7">{children}</div>
      <svg aria-hidden="true" viewBox="0 0 400 14" preserveAspectRatio="none" className="block h-3.5 w-full">
        <path d={ZIGZAG} className="fill-background" />
      </svg>
    </div>
  );
}
