import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ServerErrorView } from "./server-error-view";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

describe("ServerErrorView", () => {
  beforeEach(() => {
    refresh.mockClear();
  });

  it("menampilkan pesan umum, bukan pesan asli error, dan link kembali default ke beranda", () => {
    render(<ServerErrorView error={new Error("detail internal")} reset={vi.fn()} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Terjadi kesalahan" })).toBeInTheDocument();
    expect(screen.queryByText(/detail internal/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Kode referensi/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ke beranda" })).toHaveAttribute("href", "/");
  });

  it("Coba lagi mengambil ulang data server lalu me-reset boundary", () => {
    const reset = vi.fn();
    render(<ServerErrorView error={new Error("x")} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("menampilkan digest sebagai kode referensi dan memakai link kembali kustom", () => {
    const error = Object.assign(new Error("x"), { digest: "abc123" });
    render(<ServerErrorView error={error} reset={vi.fn()} backHref="/dashboard" backLabel="Ke dashboard" />);

    expect(screen.getByText(/Kode referensi/)).toHaveTextContent("Kode referensi: abc123");
    expect(screen.getByRole("link", { name: "Ke dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
