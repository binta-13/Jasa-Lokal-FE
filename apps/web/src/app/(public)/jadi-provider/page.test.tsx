import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import BecomeProviderPage, { metadata } from "./page";

describe("BecomeProviderPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("mengajak membuka lapak di pembuka dan penutup, tanpa memanggil API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<BecomeProviderPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    for (const name of ["Punya keahlian? Buka lapak Anda.", "Siap buka lapak?"]) {
      const section = within(screen.getByRole("region", { name }));
      expect(section.getByRole("link", { name: "Buka lapak" })).toHaveAttribute("href", "/dashboard/profil");
      expect(section.getByRole("link", { name: "Daftar akun baru" })).toHaveAttribute("href", "/register");
      // Provider lama juga bisa membuka halaman ini.
      expect(section.getByText("Sudah punya lapak? “Buka lapak” membuka Profil Provider Anda.")).toBeInTheDocument();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("langkah sesuai BE: layanan baru disebut setelah verifikasi", () => {
    render(<BecomeProviderPage />);
    const items = within(screen.getByRole("region", { name: "Empat langkah sampai lapak buka." })).getAllByRole("listitem");
    expect(items.map((item) => within(item).getByRole("heading", { level: 3 }).textContent)).toEqual([
      "Buat akun",
      "Isi profil lapak",
      "Tunggu verifikasi admin",
      "Tambah layanan, terima pesanan",
    ]);
    expect(items.map((item) => /layanan/i.test(item.textContent ?? ""))).toEqual([false, false, false, true]);
    expect(items[2]).toHaveTextContent("Sambil menunggu, atur kategori dan jam buka");
    expect(items[3]).toHaveTextContent("Setelah terverifikasi");
    expect(screen.getByText(/layanan belum bisa ditambah/)).toBeInTheDocument();
  });

  it("tidak menjanjikan hal yang tidak ada di aplikasi", () => {
    const { container } = render(<BecomeProviderPage />);
    const text = `${container.textContent} ${metadata.description}`;
    expect(text).not.toMatch(/biaya|gratis|komisi|penghasilan|pencairan|testimoni|midtrans|rupiah|\bRp\b/i);
    expect(text).not.toMatch(/\d+ (menit|jam|hari|provider)|hari kerja/i);
  });

  it("hiasan tersembunyi dari screen reader dan animasinya hanya motion-safe", () => {
    const { container } = render(<BecomeProviderPage />);
    for (const svg of container.querySelectorAll("svg")) expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByText("Lapak Anda").closest("[aria-hidden='true']")).not.toBeNull();
    const animated = [...container.querySelectorAll("[class*='animate-']")];
    expect(animated.length).toBeGreaterThan(0);
    for (const element of animated) expect(element.getAttribute("class")).toMatch(/(^|\s)motion-safe:animate-/);
  });

  it("punya judul, deskripsi, dan canonical", () => {
    expect(metadata).toMatchObject({ title: "Jadi Provider", alternates: { canonical: "/jadi-provider" } });
    expect(metadata.description).toMatch(/isi profil, tunggu verifikasi admin, lalu tambah layanan/);
  });
});
