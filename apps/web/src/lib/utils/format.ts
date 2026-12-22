const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** 75000 -> "Rp 75.000" (spasi dinormalisasi agar konsisten antar runtime). */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\s/g, " ");
}

const ratingFormat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 4.55 -> "4,6". Dibulatkan dulu karena 4.55 tersimpan sebagai 4.5499… (toFixed memberi 4.5). */
export function formatRating(value: number): string {
  return ratingFormat.format(Math.round(value * 10) / 10);
}
