import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Menjaga kontras WCAG AA pasangan token penting di :root globals.css (juga untuk dark mode nanti).
// __dirname, bukan import.meta.url: di environment jsdom URL modul bukan file://.
const read = (path: string) => readFileSync(join(__dirname, path), "utf8");
const root = read("globals.css").match(/:root\s*{([\s\S]*?)\n}/)?.[1] ?? "";
const tokens = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, name, hex]) => [name, hex]));

type Rgb = [number, number, number];

function rgb(token: string): Rgb {
  const hex = tokens[token];
  if (!hex) throw new Error(`Token tidak ditemukan: --${token}`);
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as Rgb;
}

/** Warna `top` dengan opacity `alpha` di atas `bottom`. */
const over = (top: Rgb, bottom: Rgb, alpha: number): Rgb =>
  top.map((channel, index) => channel * alpha + bottom[index]! * (1 - alpha)) as Rgb;

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Opacity dari class komponen (mis. `opacity-85` -> 0.85), agar test ikut gagal bila class-nya berubah. */
function classAlpha(path: string, pattern: RegExp): number {
  const match = read(path).match(pattern);
  if (!match?.[1]) throw new Error(`Class opacity tidak ditemukan di ${path}`);
  return Number(match[1]) / 100;
}

// [foreground, background, rasio minimum]: 4.5 untuk teks, 3 untuk elemen UI non-teks.
// Teks disabled (opacity-50 pada tombol, field, pagination nonaktif) dikecualikan WCAG.
const pairs: [string, string, number][] = [
  ["foreground", "background", 4.5],
  ["foreground", "surface", 4.5],
  ["foreground", "muted", 4.5],
  ["muted-foreground", "background", 4.5], // juga placeholder field (latar input selalu background)
  ["muted-foreground", "surface", 4.5],
  ["muted-foreground", "muted", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["primary-foreground", "primary", 4.5],
  ["primary-foreground", "primary-hover", 4.5],
  ["primary", "background", 4.5],
  ["primary", "surface", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["destructive", "background", 4.5], // juga garis kiri toast error
  ["destructive", "surface", 4.5],
  ["destructive-foreground", "destructive", 4.5],
  ["destructive", "accent", 4.5], // hover tombol Hapus di Layanan Saya
  ["warning-foreground", "warning", 4.5],
  ["inverse-foreground", "inverse", 4.5],
  ["inverse-muted", "inverse", 4.5],
  ["sun", "inverse", 4.5], // harga di papan layanan
  ["input", "background", 3],
  ["input", "surface", 3],
  ["ring", "background", 3],
  ["ring", "surface", 3],
  ["ring", "inverse", 3],
  ["primary", "inverse", 3], // garis bawah hover link CTA
  ["success-foreground", "success", 4.5], // teks badge status pesanan, juga ikon di ilustrasi
  ["success-foreground", "success-hover", 4.5], // hover tombol Selesaikan
  ["muted-foreground", "border", 4.5], // badge status netral
  ["success", "background", 3], // garis kiri toast
  ["warning", "background", 3],
  // Warna fasad dan malam (JK-51).
  ["sun-foreground", "sun", 4.5],
  ["muted-foreground", "sun", 4.5], // jumlah karakter di form ulasan
  ["accent-foreground", "sun", 4.5], // error di form ulasan
  ["teal-foreground", "teal", 4.5],
  ["salmon-foreground", "salmon", 4.5],
  ["navy-foreground", "navy", 4.5],
  ["navy", "surface", 4.5], // status di jadwal dasbor
  ["leaf-foreground", "leaf", 4.5],
  ["sky-foreground", "sky", 4.5],
  ["muted-foreground", "sky", 4.5],
  ["primary-hover", "sky", 4.5], // logo dan hover link di header publik
  ["primary-hover", "background", 4.5], // hover link di panel menu mobile
  ["night-foreground", "night", 4.5],
  ["night-muted", "night", 4.5],
  ["night-foreground", "night-deep", 4.5],
  ["night-muted", "night-deep", 4.5],
  ["background", "road", 3], // tanda tahap di timeline pesanan
  ["ring", "sky", 3],
  ["ring", "sun", 3], // tombol di papan warung dasbor
  ["ring", "night", 3],
  ["ring", "night-deep", 3],
];

describe("kontras token warna", () => {
  it.each(pairs)("%s di atas %s minimal %s:1", (foreground, background, minimum) => {
    expect(ratio(rgb(foreground), rgb(background))).toBeGreaterThanOrEqual(minimum);
  });
});

describe("kontras teks dengan opacity", () => {
  const cardPath = "../components/features/search/provider-card.tsx";
  const buttonPath = "../components/ui/button.tsx";
  const background = rgb("background");

  it("hasil pencarian yang sedang dimuat ulang tetap terbaca", () => {
    const fade = classAlpha(cardPath, /stale && "opacity-(\d+)"/);
    for (const token of ["foreground", "muted-foreground", "primary-hover"]) {
      expect(ratio(over(rgb(token), background, fade), background), token).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([
    ["secondary", /hover:bg-secondary\/(\d+)/],
    ["destructive", /hover:bg-destructive\/(\d+)/],
  ] as const)("teks di atas hover %s tetap terbaca", (variant, pattern) => {
    const hover = over(rgb(variant), background, classAlpha(buttonPath, pattern));
    expect(ratio(rgb(`${variant}-foreground`), hover)).toBeGreaterThanOrEqual(4.5);
  });
});
