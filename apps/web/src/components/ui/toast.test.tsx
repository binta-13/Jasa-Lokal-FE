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
    vi.restoreAllMocks();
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

  it("menggulir tumpukan ke toast baru tanpa memindahkan fokus", () => {
    // jsdom tidak punya layout: kartu setinggi 100px berjarak 8px, dan tumpukan hanya bisa digulir 110px.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return 8 + 108 * screen.getAllByRole("listitem").indexOf(this);
    });
    renderToasts();
    const stack = screen.getByRole("alert").parentElement!;
    let scrollTop = 0;
    Object.defineProperty(stack, "scrollTop", {
      get: () => scrollTop,
      set: (value: number) => (scrollTop = Math.min(110, Math.max(0, value))),
    });

    fireEvent.click(screen.getByRole("button", { name: "Bayar" }));
    expect(stack.scrollTop).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Lain" }));
    expect(stack.scrollTop).toBe(84); // 24px terbawah kartu pertama tetap terlihat

    const trigger = screen.getByRole("button", { name: "Info" });
    trigger.focus();
    fireEvent.click(trigger);
    // 110 jatuh di sela kartu (108 sampai 116), jadi mundur 32px.
    expect(stack.scrollTop).toBe(78);
    expect(trigger).toHaveFocus();

    // Toast lain yang ditutup tidak menggulir ulang tumpukan.
    stack.scrollTop = 0;
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Tutup notifikasi" }));
    expect(stack.scrollTop).toBe(0);
  });

  it("di HP tampil di atas dan di belakang header, mulai sm di kanan bawah, dan area kosongnya bisa diklik", () => {
    renderToasts();
    fireEvent.click(screen.getByRole("button", { name: "Bayar" }));
    const stack = screen.getByRole("alert").parentElement;
    expect(stack).toHaveClass("pointer-events-none", "max-sm:z-30", "sm:bottom-0", "sm:z-50");
    expect(stack?.className).toContain("max-sm:top-[calc(var(--toast-top)");
    expect(screen.getByRole("listitem")).toHaveClass("pointer-events-auto");
  });
});
