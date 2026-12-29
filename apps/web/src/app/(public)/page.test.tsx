import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "./page";

describe("HomePage", () => {
  it("memperkenalkan JasaKita dengan pencarian, fakta produk, section utama, dan CTA", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Jasa terpercaya di sekitar Anda");

    const search = screen.getByRole("search", { name: "Cari jasa" });
    expect(search).toHaveAttribute("action", "/cari");
    expect(within(search).getByLabelText("Jasa apa yang Anda butuhkan?")).toHaveAttribute("name", "q");

    // Fakta produk sebagai pasangan label (dt) dan nilai (dd).
    const term = screen.getByText("Batas provider menanggapi pesanan");
    expect(term.tagName).toBe("DT");
    const facts = term.closest("dl");
    expect(facts).toHaveTextContent("24 jam");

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
});
