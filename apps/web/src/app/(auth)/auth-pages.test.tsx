import { screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/components/features/auth/auth-test-utils";

import AuthLayout from "./layout";
import LoginPage from "./login/page";
import RegisterPage from "./register/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const renderPage = (page: ReactElement) => renderWithProviders(<AuthLayout>{page}</AuthLayout>);

/** Label (tanpa tanda wajib) dan autocomplete tiap kolom, sesuai urutan DOM. */
const fields = (container: HTMLElement) =>
  [...container.querySelectorAll("input")].map((input) => [
    input.labels?.[0]?.textContent?.replace(" *", ""),
    input.autocomplete,
  ]);

describe("halaman Masuk dan Daftar", () => {
  it("Masuk: form di dalam rumah, dengan urutan kolom dan tautan yang tetap", () => {
    const { container } = renderPage(<LoginPage />);

    const house = within(screen.getByRole("region", { name: "Masuk ke JasaKita" }));
    expect(house.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(house.getByRole("button", { name: "Masuk" })).toHaveAttribute("type", "submit");
    expect(house.getByRole("link", { name: "Daftar" })).toHaveAttribute("href", "/register");
    expect(fields(container)).toEqual([
      ["Email", "email"],
      ["Kata sandi", "current-password"],
    ]);
  });

  it("Daftar: form di dalam rumah, dengan urutan kolom dan tautan yang tetap", () => {
    const { container } = renderPage(<RegisterPage />);

    const house = within(screen.getByRole("region", { name: "Buat akun JasaKita" }));
    expect(house.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(house.getByRole("link", { name: "Syarat & Ketentuan" })).toHaveAttribute("href", "/syarat");
    expect(house.getByRole("link", { name: "Kebijakan Privasi" })).toHaveAttribute("href", "/privasi");
    expect(house.getByRole("link", { name: "Masuk" })).toHaveAttribute("href", "/login");
    expect(fields(container)).toEqual([
      ["Nama lengkap", "name"],
      ["Email", "email"],
      ["Nomor HP", "tel"],
      ["Kata sandi", "new-password"],
      ["Konfirmasi kata sandi", "new-password"],
    ]);
  });

  it.each([
    ["Masuk", <LoginPage key="login" />],
    ["Daftar", <RegisterPage key="register" />],
  ])("%s: hiasan disembunyikan dari screen reader dan animasinya mengikuti reduced motion", (_, page) => {
    const { container } = renderPage(page);

    const pictures = [...container.querySelectorAll("svg")];
    expect(pictures.length).toBeGreaterThan(0);
    for (const picture of pictures) expect(picture.closest("[aria-hidden='true']")).not.toBeNull();

    const animated = [...container.querySelectorAll("[class*='animate-']")];
    expect(animated.length).toBeGreaterThan(0);
    for (const element of animated) expect(element.getAttribute("class")).toMatch(/(^|\s)motion-safe:animate-/);

    // BE belum mendukung reset kata sandi dan login sosial.
    expect(container).not.toHaveTextContent(/lupa|google|facebook/i);
  });
});
