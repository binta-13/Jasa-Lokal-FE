import { buttonClassName } from "@/components/ui/button";

/**
 * Link pertama di halaman; tersembunyi sampai difokus lewat keyboard.
 *
 * Gaya tombol dipasang di span, bukan di link: `relative`, `h-10`, dan `px-4` milik tombol
 * mengalahkan `sr-only`, sehingga link yang tersembunyi tetap memakan tempat.
 */
export function SkipLink({ targetId = "konten" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md"
    >
      <span className={buttonClassName()}>Lewati ke konten</span>
    </a>
  );
}
