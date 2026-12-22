import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NotFound, { metadata } from "./not-found";

vi.mock("next/navigation", () => ({ usePathname: () => "/tidak-ada" }));

describe("NotFound global", () => {
  it("menampilkan judul 404 dengan link ke beranda dan pencarian, di dalam header dan footer publik", () => {
    render(<NotFound />);

    expect(screen.getByRole("heading", { level: 1, name: "Halaman tidak ditemukan" })).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(main).toContainElement(screen.getByRole("link", { name: "Ke beranda" }));
    expect(screen.getByRole("link", { name: "Ke beranda" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Cari jasa" })).toHaveAttribute("href", "/cari");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("memberi judul tab yang jelas", () => {
    expect(metadata.title).toBe("Halaman tidak ditemukan");
  });
});
