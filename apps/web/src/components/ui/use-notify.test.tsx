import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/client";

import { Button } from "./button";
import { ToastProvider } from "./toast";
import { useNotify } from "./use-notify";

function Trigger() {
  const notify = useNotify();
  return (
    <>
      <Button onClick={() => notify.success("Profil disimpan", "Perubahan sudah tersimpan.")}>Sukses</Button>
      <Button onClick={() => notify.error("Gagal menyimpan", new ApiError("VALIDATION_ERROR", "Kota wajib diisi", 400))}>
        Gagal API
      </Button>
      <Button onClick={() => notify.error("Gagal keluar", new Error("detail internal"))}>Gagal lain</Button>
    </>
  );
}

function renderTrigger() {
  render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
  );
}

describe("useNotify", () => {
  it("success menampilkan toast sukses di region polite beserta deskripsinya", () => {
    renderTrigger();
    fireEvent.click(screen.getByRole("button", { name: "Sukses" }));

    const polite = screen.getByRole("status");
    expect(within(polite).getByText("Profil disimpan")).toBeInTheDocument();
    expect(within(polite).getByText("Perubahan sudah tersimpan.")).toBeInTheDocument();
  });

  it("error menampilkan toast error dengan pesan dari ApiError", () => {
    renderTrigger();
    fireEvent.click(screen.getByRole("button", { name: "Gagal API" }));

    const urgent = screen.getByRole("alert");
    expect(within(urgent).getByText("Gagal menyimpan")).toBeInTheDocument();
    expect(within(urgent).getByText("Kota wajib diisi")).toBeInTheDocument();
  });

  it("error memakai pesan umum untuk error selain ApiError", () => {
    renderTrigger();
    fireEvent.click(screen.getByRole("button", { name: "Gagal lain" }));

    const urgent = screen.getByRole("alert");
    expect(within(urgent).getByText("Gagal keluar")).toBeInTheDocument();
    expect(within(urgent).getByText("Terjadi kesalahan. Coba lagi.")).toBeInTheDocument();
    expect(screen.queryByText(/detail internal/)).not.toBeInTheDocument();
  });
});
