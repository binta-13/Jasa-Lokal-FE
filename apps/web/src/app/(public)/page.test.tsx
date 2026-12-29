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
      "Jasa yang paling sering dicari",
      "Dari cari sampai selesai, semuanya jelas",
      "Dibuat agar Anda tenang memesan jasa",
      "Pertanyaan yang sering diajukan",
      "Siap menemukan jasa yang Anda butuhkan?",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }

    expect(screen.getByRole("link", { name: "Servis AC" })).toHaveAttribute("href", "/cari?category=servis-ac");
    expect(screen.getByRole("link", { name: "Gabung jadi provider" })).toHaveAttribute("href", "/jadi-provider");
  });
});
