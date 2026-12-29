export type ClassValue = string | false | null | undefined;

/**
 * Menggabungkan className dan membuang nilai falsy.
 *
 * Tidak menyelesaikan konflik utility Tailwind (bukan tailwind-merge):
 * `cn("px-4", "px-2")` menghasilkan keduanya, dan yang menang ditentukan
 * urutan di CSS, bukan urutan argumen. Hindari override class yang bentrok.
 */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
console.log("x");
