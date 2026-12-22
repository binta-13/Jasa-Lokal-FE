import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("menampilkan judul, deskripsi, dan aksi bila ada", () => {
    render(<EmptyState title="Belum ada layanan" description="Tambahkan layanan pertama." action={<a href="/x">Tambah</a>} />);

    expect(screen.getByText("Belum ada layanan")).toBeInTheDocument();
    expect(screen.getByText("Tambahkan layanan pertama.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tambah" })).toHaveAttribute("href", "/x");
  });

  it("judul berupa paragraf secara default dan bisa dijadikan heading", () => {
    const { rerender } = render(<EmptyState title="Kosong" description="Tidak ada data." />);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    rerender(<EmptyState title="Kosong" description="Tidak ada data." headingAs="h2" />);
    expect(screen.getByRole("heading", { level: 2, name: "Kosong" })).toBeInTheDocument();
  });
});
