import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "./site-header";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

describe("SiteHeader", () => {
  beforeEach(() => {
    navigation.pathname = "/cari";
  });

  it("merender link navigasi dan aksi, dengan aria-current pada halaman aktif", () => {
    render(<SiteHeader />);

    // Panel mobile masih tertutup (hidden), jadi hanya nav desktop yang terbaca.
    const nav = screen.getByRole("navigation", { name: "Utama" });
    expect(within(nav).getByRole("link", { name: "Cari Jasa" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Beranda" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Jadi Provider" })).toHaveAttribute("href", "/jadi-provider");

    expect(screen.getByRole("link", { name: "Masuk" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Daftar" })).toHaveAttribute("href", "/register");
  });

  it("menu mobile membuka lewat tombol dan menutup lewat Esc atau klik link", () => {
    render(<SiteHeader />);

    const button = screen.getByRole("button", { name: "Menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(panel).toBeVisible();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
    expect(button).toHaveFocus();

    fireEvent.click(button);
    fireEvent.click(within(panel as HTMLElement).getByRole("link", { name: "Beranda" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});
