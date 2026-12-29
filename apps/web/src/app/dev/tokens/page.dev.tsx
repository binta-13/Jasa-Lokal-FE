// Pratinjau design token (JK-06). Hanya tersedia saat `next dev`:
// ekstensi `.dev.tsx` tidak terdaftar di pageExtensions saat build (lihat next.config.ts).
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pratinjau token",
  robots: { index: false, follow: false },
};

const colorTokens = [
  { name: "background", className: "bg-background" },
  { name: "foreground", className: "bg-foreground" },
  { name: "surface", className: "bg-surface" },
  { name: "muted", className: "bg-muted" },
  { name: "muted-foreground", className: "bg-muted-foreground" },
  { name: "border", className: "bg-border" },
  { name: "input", className: "bg-input" },
  { name: "ring", className: "bg-ring" },
  { name: "primary", className: "bg-primary" },
  { name: "primary-hover", className: "bg-primary-hover" },
  { name: "primary-foreground", className: "bg-primary-foreground" },
  { name: "secondary", className: "bg-secondary" },
  { name: "accent", className: "bg-accent" },
  { name: "inverse", className: "bg-inverse" },
  { name: "inverse-muted", className: "bg-inverse-muted" },
  { name: "sun", className: "bg-sun" },
  { name: "teal", className: "bg-teal" },
  { name: "sky", className: "bg-sky" },
  { name: "salmon", className: "bg-salmon" },
  { name: "navy", className: "bg-navy" },
  { name: "leaf", className: "bg-leaf" },
  { name: "road", className: "bg-road" },
  { name: "night", className: "bg-night" },
  { name: "night-deep", className: "bg-night-deep" },
  { name: "night-muted", className: "bg-night-muted" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "destructive", className: "bg-destructive" },
] as const;

const typeScale = [
  { name: "text-4xl / bold", className: "text-4xl font-bold" },
  { name: "text-2xl / semibold", className: "text-2xl font-semibold" },
  { name: "text-lg / medium", className: "text-lg font-medium" },
  { name: "text-base / normal", className: "text-base" },
  { name: "text-sm / muted", className: "text-sm text-muted-foreground" },
] as const;

const radiusTokens = [
  { name: "rounded-sm", className: "rounded-sm" },
  { name: "rounded-md", className: "rounded-md" },
  { name: "rounded-lg", className: "rounded-lg" },
  { name: "rounded-xl", className: "rounded-xl" },
  { name: "rounded-full", className: "rounded-full" },
] as const;

const shadowTokens = [
  { name: "shadow-sm", className: "shadow-sm" },
  { name: "shadow-md", className: "shadow-md" },
  { name: "shadow-lg", className: "shadow-lg" },
] as const;

export default function TokensPreviewPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">JasaKita</h1>
        <p className="text-muted-foreground">Pratinjau design token (sementara).</p>
      </header>

      <section aria-labelledby="warna" className="space-y-4">
        <h2 id="warna" className="text-xl font-semibold">
          Warna
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {colorTokens.map((token) => (
            <li key={token.name} className="space-y-2">
              <div className={`h-16 rounded-lg border ${token.className}`} />
              <p className="text-sm font-medium">{token.name}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tipografi" className="space-y-4">
        <h2 id="tipografi" className="text-xl font-semibold">
          Tipografi
        </h2>
        <ul className="space-y-3">
          {typeScale.map((item) => (
            <li key={item.name} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="w-44 shrink-0 text-xs text-muted-foreground">{item.name}</span>
              <span className={item.className}>Cari jasa terpercaya di sekitar Anda</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="radius" className="space-y-4">
        <h2 id="radius" className="text-xl font-semibold">
          Radius
        </h2>
        <ul className="flex flex-wrap gap-6">
          {radiusTokens.map((token) => (
            <li key={token.name} className="space-y-2 text-center">
              <div className={`size-20 border-2 border-primary bg-muted ${token.className}`} />
              <p className="text-sm">{token.name}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="shadow" className="space-y-4">
        <h2 id="shadow" className="text-xl font-semibold">
          Shadow
        </h2>
        <ul className="flex flex-wrap gap-8">
          {shadowTokens.map((token) => (
            <li key={token.name} className="space-y-3 text-center">
              <div className={`size-24 rounded-lg bg-background ${token.className}`} />
              <p className="text-sm">{token.name}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
