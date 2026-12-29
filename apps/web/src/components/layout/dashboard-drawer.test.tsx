import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DashboardDrawer } from "./dashboard-drawer";

const navigation = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

// jsdom tidak mendukung navigasi dokumen; cegah default agar tidak ada noise.
function TestLink() {
  return (
    <Link href="/dashboard/pesanan" onClick={(event) => event.preventDefault()}>
      Pesanan Saya
    </Link>
  );
}

function renderDrawer() {
  return render(
    <DashboardDrawer>
      <TestLink />
    </DashboardDrawer>,
  );
}

function getDialog() {
  // Dialog tertutup tidak masuk accessibility tree, jadi diambil lewat selector.
  const dialog = document.querySelector("dialog");
  if (!dialog) throw new Error("dialog tidak ditemukan");
  return dialog;
}

describe("DashboardDrawer", () => {
  beforeEach(() => {
    navigation.pathname = "/dashboard";
  });

  it("membuka lewat tombol, menutup lewat Esc, dan fokus kembali ke tombol", () => {
    renderDrawer();
    const trigger = screen.getByRole("button", { name: "Buka menu" });
    const dialog = getDialog();
    expect(dialog).not.toHaveAttribute("open");

    fireEvent.click(trigger);
    expect(dialog).toHaveAttribute("open");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Menu dasbor" })).toBe(dialog);

    // Browser mengirim event `cancel` saat Esc ditekan pada dialog modal.
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog).not.toHaveAttribute("open");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("menutup lewat tombol tutup dan klik link", () => {
    renderDrawer();
    const trigger = screen.getByRole("button", { name: "Buka menu" });
    const dialog = getDialog();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Tutup menu" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("link", { name: "Pesanan Saya" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("tertutup saat pathname berubah", () => {
    const { rerender } = renderDrawer();
    fireEvent.click(screen.getByRole("button", { name: "Buka menu" }));
    expect(getDialog()).toHaveAttribute("open");

    navigation.pathname = "/dashboard/pesanan";
    rerender(
      <DashboardDrawer>
        <TestLink />
      </DashboardDrawer>,
    );
    expect(getDialog()).not.toHaveAttribute("open");
  });
});
