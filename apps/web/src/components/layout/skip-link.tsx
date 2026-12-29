import { buttonClassName } from "@/components/ui/button";

/** Link pertama di halaman; tersembunyi sampai difokus lewat keyboard. */
export function SkipLink({ targetId = "konten" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className={buttonClassName({
        className: "sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50",
      })}
    >
      Lewati ke konten
    </a>
  );
}
