/**
 * Inisial dari dua kata pertama: "Budi Teknik" -> "BT", "Kinclong" -> "K". Simbol dan emoji
 * diabaikan ("Budi & Sons" -> "BS"). String kosong bila nama tidak punya huruf atau angka.
 */
export function initials(name: string): string {
  const words = name.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’.-]*/gu) ?? [];
  return words
    .slice(0, 2)
    .map((word) => String.fromCodePoint(word.codePointAt(0)!))
    .join("")
    .toUpperCase();
}
