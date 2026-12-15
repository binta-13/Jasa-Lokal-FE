import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Menjaga kontras WCAG AA pasangan token penting di :root globals.css (juga untuk dark mode nanti).
// __dirname, bukan import.meta.url: di environment jsdom URL modul bukan file://.
const css = readFileSync(join(__dirname, "globals.css"), "utf8");
const root = css.match(/:root\s*{([\s\S]*?)\n}/)?.[1] ?? "";
const tokens = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, name, hex]) => [name, hex]));

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const fg = tokens[foreground];
  const bg = tokens[background];
  if (!fg || !bg) throw new Error(`Token tidak ditemukan: --${fg ? background : foreground}`);
  const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

// [foreground, background, rasio minimum]: 4.5 untuk teks, 3 untuk elemen UI non-teks.
const pairs: [string, string, number][] = [
  ["foreground", "background", 4.5],
  ["muted-foreground", "background", 4.5],
  ["muted-foreground", "surface", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["primary-foreground", "primary", 4.5],
  ["primary-foreground", "primary-hover", 4.5],
  ["primary", "background", 4.5],
  ["destructive", "background", 4.5],
  ["destructive-foreground", "destructive", 4.5],
  ["inverse-foreground", "inverse", 4.5],
  ["inverse-muted", "inverse", 4.5],
  ["input", "background", 3],
  ["input", "surface", 3],
  ["ring", "background", 3],
  ["ring", "surface", 3],
  ["ring", "inverse", 3],
];

describe("kontras token warna", () => {
  it.each(pairs)("%s di atas %s minimal %s:1", (foreground, background, minimum) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(minimum);
  });
});
