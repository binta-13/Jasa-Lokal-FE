/**
 * Arahkan ke halaman login setelah sesi tidak bisa dipulihkan. `next` menyimpan halaman
 * asal agar bisa dikembalikan setelah login (dibaca halaman login di JK-15b).
 * Dipisah ke modul sendiri agar bisa di-mock di test (jsdom tidak mendukung navigasi).
 */
export function redirectToLogin(): void {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (pathname === "/login") return;
  const next = encodeURIComponent(`${pathname}${search}`);
  // Dipanggil dari luar React (tanpa useRouter). Full reload juga membuang cache query
  // milik sesi lama.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${next}`);
}
