import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";

import { ErrorState } from "./error-state";

describe("ErrorState", () => {
  it("menampilkan pesan dari ApiError dan memanggil onRetry lewat Coba lagi", () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new ApiError("UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia", 503)} onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Service sedang tidak tersedia");
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("memakai pesan umum untuk error selain ApiError", () => {
    render(<ErrorState error={new Error("detail internal")} onRetry={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Terjadi kesalahan. Coba lagi.");
    expect(screen.queryByText(/detail internal/)).not.toBeInTheDocument();
  });

  it("hanya menampilkan judul bila diisi", () => {
    const { rerender } = render(<ErrorState error={null} onRetry={vi.fn()} />);
    expect(screen.queryByText("Gagal memuat data")).not.toBeInTheDocument();

    rerender(<ErrorState error={null} onRetry={vi.fn()} title="Gagal memuat data" />);
    expect(screen.getByText("Gagal memuat data")).toBeInTheDocument();
  });
});
