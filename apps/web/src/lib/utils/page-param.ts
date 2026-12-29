const MAX_PAGE = 10_000;

/** Nomor halaman dari `?page=`, aturannya sama dengan /cari. Nilai tidak valid menjadi 1, bukan error. */
export function parsePageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[1-9]\d{0,4}$/.test(raw)) return 1;
  const page = Number(raw);
  return page <= MAX_PAGE ? page : 1;
}
