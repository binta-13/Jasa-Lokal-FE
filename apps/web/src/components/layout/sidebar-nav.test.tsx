import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SidebarNav } from "./sidebar-nav";

const navigation = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

function currentLinks() {
  const nav = screen.getByRole("navigation", { name: "Dasbor" });
  return within(nav)
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent);
}

describe("SidebarNav", () => {
  it("merender grup Customer dan Provider beserta item dari nav-config", () => {
    navigation.pathname = "/dashboard";
    render(<SidebarNav />);

    const items = (name: string) =>
      within(screen.getByRole("list", { name }))
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]);
    expect(items("Provider")).toEqual([
      ["Ringkasan", "/dashboard"],
      ["Pesanan Masuk", "/dashboard/pesanan-masuk"],
      ["Layanan Saya", "/dashboard/layanan"],
      ["Profil Provider", "/dashboard/profil"],
    ]);
    expect(items("Customer")).toEqual([["Pesanan Saya", "/dashboard/pesanan"]]);
  });

  it("aria-current hanya pada Ringkasan di /dashboard", () => {
    navigation.pathname = "/dashboard";
    render(<SidebarNav />);
    expect(currentLinks()).toEqual(["Ringkasan"]);
  });

  it("item lain aktif untuk sub-path, dan Ringkasan tidak ikut aktif", () => {
    navigation.pathname = "/dashboard/layanan/123";
    render(<SidebarNav />);
    expect(currentLinks()).toEqual(["Layanan Saya"]);
  });

  it("/dashboard/pesanan-masuk tidak mengaktifkan /dashboard/pesanan", () => {
    navigation.pathname = "/dashboard/pesanan-masuk";
    render(<SidebarNav />);
    expect(currentLinks()).toEqual(["Pesanan Masuk"]);
  });

  it("ID label grup unik saat dirender dua kali", () => {
    navigation.pathname = "/dashboard";
    render(
      <>
        <SidebarNav />
        <SidebarNav />
      </>,
    );
    const ids = screen.getAllByRole("list").map((list) => list.getAttribute("aria-labelledby"));
    expect(new Set(ids).size).toBe(4);
  });
});
