import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "./button";
import { ToastProvider, useToast } from "./toast";

function Trigger() {
  const { toast } = useToast();
  return (
    <>
      <Button onClick={() => toast({ title: "Layanan disimpan", variant: "success" })}>Simpan</Button>
      <Button onClick={() => toast({ title: "Pembayaran gagal", variant: "error" })}>Bayar</Button>
      <Button onClick={() => toast({ title: "Gagal lain", description: "Detail", variant: "error" })}>Lain</Button>
      <Button onClick={() => toast({ title: "Info baru" })}>Info</Button>
    </>
  );
}

const renderToasts = () =>
  render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
  );

describe("Toast", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("muncul di region live sesuai varian dan bisa ditutup", () => {
    renderToasts();

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    fireEvent.click(screen.getByRole("button", { name: "Bayar" }));

    const polite = screen.getByRole("status");
    expect(polite).toHaveAttribute("aria-live", "polite");
    expect(within(polite).getByText("Layanan disimpan")).toBeInTheDocument();
    expect(within(screen.getByRole("alert")).getByText("Pembayaran gagal")).toBeInTheDocument();

    fireEvent.click(within(polite).getByRole("button", { name: "Tutup notifikasi" }));
    expect(within(polite).queryByText("Layanan disimpan")).not.toBeInTheDocument();
  });

  it("toast sukses hilang sendiri, toast error tetap sampai ditutup lewat tombol yang bisa difokus", () => {
    vi.useFakeTimers();
    renderToasts();

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    fireEvent.click(screen.getByRole("button", { name: "Bayar" }));
    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.queryByText("Layanan disimpan")).not.toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("Pembayaran gagal")).toBeInTheDocument();

    const close = within(alert).getByRole("button", { name: "Tutup notifikasi" });
    close.focus();
    expect(close).toHaveFocus();
    fireEvent.click(close);
    expect(within(alert).queryByText("Pembayaran gagal")).not.toBeInTheDocument();
  });

  it("menggabungkan error identik dan membatasi jumlah toast", () => {
    renderToasts();
    const alert = screen.getByRole("alert");

    for (let index = 0; index < 4; index += 1) fireEvent.click(screen.getByRole("button", { name: "Bayar" }));
    expect(within(alert).getAllByText("Pembayaran gagal")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Lain" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    fireEvent.click(screen.getByRole("button", { name: "Info" }));
    // Maksimal 3 tampil: error terlama dibuang.
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(within(alert).queryByText("Pembayaran gagal")).not.toBeInTheDocument();
  });
});
