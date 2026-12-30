import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PublicProvider } from "@/lib/api/provider-directory";

import { FALLBACK_TONE } from "@/components/features/stall/category-tone";
import { ProviderCard } from "./provider-card";

const category = (slug: string, name = slug) => ({ id: slug, slug, name });

function renderCard(overrides: Partial<PublicProvider> = {}, stale = false) {
  const provider: PublicProvider = {
    id: "p/1",
    displayName: "Budi Teknik",
    bio: "Cuci dan servis AC.",
    city: "Bandung",
    latitude: null,
    longitude: null,
    ratingAvg: 4.55,
    ratingCount: 10,
    createdAt: "2026-12-01T00:00:00.000Z",
    categories: [category("servis-ac", "Servis AC"), category("taman", "Taman")],
    ...overrides,
  };
  render(<ProviderCard provider={provider} stale={stale} />);
  const card = screen.getByRole("heading", { level: 3 }).closest("li") as HTMLElement;
  // Panel warna adalah elemen tepat setelah atap; isi kartu ada setelahnya.
  const panel = card.querySelector("svg")?.nextElementSibling as HTMLElement;
  return { card, panel, body: panel.nextElementSibling as HTMLElement };
}

describe("ProviderCard", () => {
  it("menaut ke profil lewat nama dan tombol Lihat profil", () => {
    renderCard();
    for (const name of ["Budi Teknik", "Lihat profil Budi Teknik"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", "/provider/p%2F1");
    }
  });

  it("memakai warna kategori pertama dan inisial nama", () => {
    const { panel } = renderCard();
    expect(panel).toHaveClass("bg-sun", "text-sun-foreground");
    expect(within(panel).getByText("BT")).toHaveAttribute("aria-hidden", "true");
    expect(within(panel).getAllByRole("link").map((link) => link.textContent)).toEqual(["Servis AC", "Taman"]);
  });

  it.each([
    ["tanpa kategori", []],
    ["kategori tidak dikenal", [category("les-privat", "Les Privat")]],
    ["slug yang sama dengan properti bawaan objek", [category("constructor")]],
  ])("memakai warna cadangan: %s", (_, categories) => {
    const { panel } = renderCard({ categories });
    expect(panel).toHaveClass(...FALLBACK_TONE.split(" "));
    expect(within(panel).queryAllByRole("link")).toHaveLength(categories.length);
  });

  it("menampilkan rating dan jumlah ulasan", () => {
    const { body } = renderCard();
    expect(body).toHaveTextContent("Rating 4,6 dari 5");
    expect(body).toHaveTextContent("Bandung · 10 ulasan");
  });

  it("provider tanpa rating tidak menampilkan angka 0", () => {
    const { card } = renderCard({ ratingAvg: 0, ratingCount: 0, bio: null });
    expect(within(card).getByText("Belum ada ulasan")).toBeInTheDocument();
    expect(card).not.toHaveTextContent(/\d|★|Rating/);
  });

  it.each([
    ["Kinclong", "K"],
    ["Budi & Sons", "BS"],
  ])("inisial untuk nama %s", (displayName, expected) => {
    const { panel } = renderCard({ displayName });
    expect(within(panel).getByText(expected)).toBeInTheDocument();
  });

  it("nama tanpa huruf memakai ikon sebagai pengganti inisial", () => {
    const { panel } = renderCard({ displayName: "***" });
    expect(panel.querySelector("[aria-hidden] > svg")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "***" })).toBeInTheDocument();
  });

  it("hanya meredupkan isi kartu saat hasil lama masih tampil", () => {
    const { card, panel, body } = renderCard({}, true);
    expect(body.className).toContain("opacity-");
    expect(card.className).not.toContain("opacity-");
    expect(panel.className).not.toContain("opacity-");
  });
});
