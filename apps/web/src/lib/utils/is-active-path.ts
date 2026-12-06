/**
 * Apakah `href` aktif untuk `pathname` saat ini.
 * `/` hanya cocok persis; href lain juga aktif untuk sub-path-nya
 * (`/cari` aktif di `/cari/servis-ac`), kecuali `exact` diset.
 */
export function isActivePath(pathname: string, href: string, { exact = false }: { exact?: boolean } = {}): boolean {
  if (exact || href === "/") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
