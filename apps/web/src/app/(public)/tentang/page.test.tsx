import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AboutPage, { metadata } from "./page";

describe("AboutPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("satu h1, ajakan ke pencarian dan jadi provider, tanpa memanggil API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { container } = render(<AboutPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const closing = within(screen.getByRole("region", { name: "Mulai dari mana?" }));
    expect(closing.getByRole("link", { name: "Cari jasa" })).toHaveAttribute("href", "/cari");
    expect(closing.getByRole("link", { name: "Jadi provider" })).toHaveAttribute("href", "/jadi-provider");
    for (const svg of container.querySelectorAll("svg")) expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("jujur soal pembayaran dan tidak mengarang fakta", () => {
    const { container } = render(<AboutPage />);
    expect(screen.getByText(/Pembayaran online belum tersedia/)).toBeInTheDocument();
    const text = `${container.textContent} ${metadata.description}`;
    expect(text).not.toMatch(/midtrans|sejak|didirikan|\bPT\b|komisi|gratis|biaya|pengguna|whatsapp|hubungi|@|\bRp\b/i);
    expect(text).not.toMatch(/\d+ (menit|jam|hari|provider|kota)/i);
  });

  it("punya judul, deskripsi, dan canonical", () => {
    expect(metadata).toMatchObject({ title: "Tentang", alternates: { canonical: "/tentang" } });
    expect(metadata.description).toBeTruthy();
  });
});
