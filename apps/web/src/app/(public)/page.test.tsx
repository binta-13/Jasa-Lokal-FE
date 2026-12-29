import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "./page";

describe("HomePage", () => {
  it("memperkenalkan JasaKita dengan pencarian, section utama, dan CTA", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Butuh tukang? Ada di gang sebelah.");

    const search = screen.getByRole("search", { name: "Cari jasa" });
    expect(search).toHaveAttribute("action", "/cari");
    expect(search).toHaveAttribute("method", "get");
    expect(within(search).getByRole("button", { name: "Cari" })).toHaveAttribute("type", "submit");
    expect(within(search).getByLabelText("Jasa apa yang Anda butuhkan?")).toHaveAttribute("name", "q");

    for (const name of [
      "Dari cari sampai selesai, semuanya jelas",
      "Dibuat agar Anda tenang memesan jasa",
      "Pertanyaan yang sering diajukan",
      "Siap menemukan jasa yang Anda butuhkan?",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }

    expect(screen.getByRole("link", { name: "Gabung jadi provider" })).toHaveAttribute("href", "/jadi-provider");
  });

  it("menampilkan enam kategori sebagai rumah yang menaut ke hasil pencarian", () => {
    render(<HomePage />);

    const street = screen.getByRole("navigation", { name: "Kategori jasa" });
    const links = within(street).getAllByRole("link");
    // Nama tautan hanya berasal dari teks: ilustrasinya disembunyikan dari screen reader.
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Kebersihan Rumah", "/cari?category=kebersihan-rumah"],
      ["Servis AC", "/cari?category=servis-ac"],
      ["Perbaikan Rumah", "/cari?category=perbaikan-rumah"],
      ["Elektronik", "/cari?category=elektronik"],
      ["Pindahan", "/cari?category=pindahan"],
      ["Taman", "/cari?category=taman"],
    ]);
    for (const link of links) {
      expect(link).toHaveAccessibleName(link.textContent ?? "");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("menganimasikan hiasan hanya bila reduced motion tidak aktif", () => {
    const { container } = render(<HomePage />);

    const animated = [...container.querySelectorAll("[class*='animate-']")];
    expect(animated.length).toBeGreaterThan(0);
    for (const element of animated) {
      expect(element.getAttribute("class")).toMatch(/(^|\s)motion-safe:animate-/);
      expect(element).toHaveAttribute("aria-hidden", "true");
    }
  });
});
