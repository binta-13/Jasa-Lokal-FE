import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import DashboardLayout from "@/app/(dashboard)/layout";
import { API, fail, mockSession, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { DashboardHeader } from "./dashboard-header";

const navigation = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ replace: vi.fn() }),
}));

const PROVIDER_TABS = [
  ["Ringkasan", "/dashboard"],
  ["Pesanan Masuk", "/dashboard/pesanan-masuk"],
  ["Layanan Saya", "/dashboard/layanan"],
  ["Profil Provider", "/dashboard/profil"],
] as const;

const tabs = async () => within(await screen.findByRole("navigation", { name: "Tab dasbor" }));

async function expectTabs(expected: readonly (readonly [string, string])[]) {
  const links = (await tabs()).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(expected.map(([, href]) => href));
  links.forEach((link, index) => expect(link).toHaveAccessibleName(expected[index]![0]));
}

/** Label dan tujuan menu di drawer yang sedang terbuka. */
function drawerItems() {
  fireEvent.click(screen.getByRole("button", { name: "Buka menu" }));
  const drawer = within(screen.getByRole("dialog", { name: "Menu dasbor" }));
  const nav = within(drawer.getByRole("navigation", { name: "Dasbor" }));
  expect(drawer.queryByRole("button", { name: "Keluar" })).not.toBeInTheDocument();
  return nav.getAllByRole("link").map((link) => link.textContent);
}

describe("DashboardHeader", () => {
  beforeEach(() => {
    navigation.pathname = "/dashboard";
  });

  it("customer: semua menu ada di tab dan drawer", async () => {
    mockSession({ provider: false });
    renderWithClient(<DashboardHeader />);
    await expectTabs([
      ["Ringkasan", "/dashboard"],
      ["Pesanan Saya", "/dashboard/pesanan"],
      ["Jadi Provider", "/dashboard/profil"],
    ]);
    expect(drawerItems()).toEqual(["Ringkasan", "Pesanan Saya", "Jadi Provider"]);
    // Penanda untuk --toast-top di globals.css: toast tampil di bawah tab.
    expect(screen.getByRole("banner")).toHaveAttribute("data-dashboard-header");
  });

  it("provider: empat tab berlabel pendek, dan Pesanan Saya ada di drawer", async () => {
    mockSession({ provider: true });
    renderWithClient(<DashboardHeader />);
    await expectTabs(PROVIDER_TABS);
    const links = (await tabs()).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Ringkasan", "Pesanan", "Layanan", "Profil"]);
    expect(drawerItems()).toEqual([...PROVIDER_TABS.map(([label]) => label), "Pesanan Saya"]);
  });

  it("tab baru tampil setelah jenis akun pasti; bila gagal dimuat memakai menu provider", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/provider/me`, () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia")));
    renderWithClient(<DashboardHeader />);
    expect(screen.queryByRole("navigation", { name: "Tab dasbor" })).not.toBeInTheDocument();
    await expectTabs(PROVIDER_TABS);
  });

  it.each([
    ["/dashboard", ["Ringkasan"]],
    ["/dashboard/pesanan-masuk/o-1", ["Pesanan Masuk"]],
    // Pesanan Saya tidak punya tab di menu provider; tab Pesanan Masuk tidak boleh ikut aktif.
    ["/dashboard/pesanan", []],
  ])("provider di %s: tab aktif %j", async (pathname, active) => {
    navigation.pathname = pathname;
    mockSession({ provider: true });
    renderWithClient(<DashboardHeader />);
    const links = (await tabs()).getAllByRole("link");
    const current = links.filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.getAttribute("aria-label") ?? link.textContent)).toEqual(active);
  });
});

describe("DashboardLayout", () => {
  it("Keluar ada di sidebar desktop dan di header HP", async () => {
    mockSession({ provider: true });
    renderWithClient(<DashboardLayout>Isi halaman</DashboardLayout>);
    expect(await screen.findByText("Isi halaman")).toBeInTheDocument();

    const sidebar = within(screen.getByRole("complementary"));
    const header = within(screen.getByRole("banner"));
    expect(sidebar.getByRole("button", { name: "Keluar" })).toBeInTheDocument();
    expect(header.getByRole("button", { name: "Keluar" })).toBeInTheDocument();
    expect(sidebar.getByText("budi@contoh.id")).toBeInTheDocument();
    await waitFor(() => expect(sidebar.getByRole("link", { name: "Pesanan Saya" })).toBeInTheDocument());
  });
});
