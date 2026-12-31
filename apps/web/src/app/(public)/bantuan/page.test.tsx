import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import HelpPage, { metadata } from "./page";

const answerOf = (question: string) => screen.getByText(question).closest("details")!;

describe("HelpPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("satu h1 dan lima kelompok berurutan dengan id unik, tanpa memanggil API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { container } = render(<HelpPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const titles = ["Akun", "Memesan", "Pembayaran dan pembatalan", "Ulasan", "Untuk provider"];
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(titles);
    for (const name of titles) {
      const items = within(screen.getByRole("region", { name })).getAllByRole("group");
      // <details> native: bisa dibuka dengan keyboard tanpa JavaScript.
      for (const item of items) expect(item.querySelector(":scope > summary")).not.toBeNull();
    }
    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const svg of container.querySelectorAll("svg")) expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("menulis terus terang yang belum bisa dilakukan", () => {
    render(<HelpPage />);
    expect(answerOf("Bagaimana cara membayar?")).toHaveTextContent("Pembayaran online belum tersedia");
    expect(answerOf("Bagaimana jika lupa kata sandi?")).toHaveTextContent("belum bisa diatur ulang");
    expect(answerOf("Bisakah mengubah data akun atau menghapus akun?")).toHaveTextContent("Belum bisa");
    expect(answerOf("Bisakah mengubah jadwal atau alamat?")).toHaveTextContent("Belum bisa");
  });

  it("tidak menyebut Midtrans, kontak, biaya, atau lama proses", () => {
    const { container } = render(<HelpPage />);
    const text = `${container.textContent} ${metadata.description}`;
    expect(text).not.toMatch(/midtrans|biaya|komisi|gratis|whatsapp|hubungi|customer service|@|\bRp\b/i);
    expect(text).not.toMatch(/\d+ (menit|jam|hari)|hari kerja/i);
  });

  it("punya judul, deskripsi, dan canonical", () => {
    expect(metadata).toMatchObject({ title: "Bantuan", alternates: { canonical: "/bantuan" } });
    expect(metadata.description).toBeTruthy();
  });
});
