import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { ToastProvider, useToast } from "./toast";

function Trigger() {
  const { toast } = useToast();
  return (
    <>
      <Button onClick={() => toast({ title: "Layanan disimpan", variant: "success" })}>Simpan</Button>
      <Button onClick={() => toast({ title: "Pembayaran gagal", variant: "error" })}>Bayar</Button>
    </>
  );
}

describe("Toast", () => {
  it("muncul di region live sesuai varian dan bisa ditutup", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    fireEvent.click(screen.getByRole("button", { name: "Bayar" }));

    const polite = screen.getByRole("status");
    expect(polite).toHaveAttribute("aria-live", "polite");
    expect(within(polite).getByText("Layanan disimpan")).toBeInTheDocument();
    expect(within(screen.getByRole("alert")).getByText("Pembayaran gagal")).toBeInTheDocument();

    fireEvent.click(within(polite).getByRole("button", { name: "Tutup notifikasi" }));
    expect(within(polite).queryByText("Layanan disimpan")).not.toBeInTheDocument();
  });
});
