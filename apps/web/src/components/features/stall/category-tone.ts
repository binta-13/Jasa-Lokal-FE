// Warna panel kartu per kategori. Pasangan teksnya dijaga contrast.test.ts.
// Map, bukan objek biasa: slug seperti "constructor" tidak boleh cocok dengan prototype.
const tones = new Map([
  ["kebersihan-rumah", "bg-teal text-teal-foreground"],
  ["servis-ac", "bg-sun text-sun-foreground"],
  ["perbaikan-rumah", "bg-salmon text-salmon-foreground"],
  ["elektronik", "bg-navy text-navy-foreground"],
  ["pindahan", "bg-primary text-primary-foreground"],
  ["taman", "bg-leaf text-leaf-foreground"],
]);

export const FALLBACK_TONE = "bg-sky text-sky-foreground";

export function categoryTone(slug: string | undefined): string {
  return (slug && tones.get(slug)) || FALLBACK_TONE;
}
