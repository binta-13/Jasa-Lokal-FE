import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authError, authOk, mockAuthEndpoint, renderWithProviders } from "./auth-test-utils";
import { RegisterForm } from "./register-form";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

describe("RegisterForm", () => {
  afterEach(() => replace.mockClear());

  it("memvalidasi format nomor HP dan kecocokan konfirmasi kata sandi", async () => {
    renderWithProviders(<RegisterForm />);

    const phone = screen.getByRole("textbox", { name: "Nomor HP" });
    const confirm = screen.getByLabelText(/^Konfirmasi kata sandi/);
    const submit = screen.getByRole("button", { name: "Daftar" });

    fireEvent.change(screen.getByRole("textbox", { name: "Nama lengkap" }), { target: { value: "Budi Santoso" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "budi@contoh.id" } });
    fireEvent.change(phone, { target: { value: "12345" } });
    fireEvent.change(screen.getByLabelText(/^Kata sandi/), { target: { value: "rahasia123" } });
    fireEvent.change(confirm, { target: { value: "rahasia456" } });

    fireEvent.click(submit);
    expect(await screen.findByText(/Nomor HP harus diawali 08/)).toBeInTheDocument();
    expect(phone).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(phone, { target: { value: "081234567890" } });
    fireEvent.click(submit);
    expect(await screen.findByText("Konfirmasi kata sandi tidak cocok")).toBeInTheDocument();
    expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(phone).not.toHaveAttribute("aria-invalid");
  });

  it("mengirim data tanpa confirmPassword lalu pindah ke dashboard", async () => {
    const bodies = mockAuthEndpoint("register", () => authOk(201));
    renderWithProviders(<RegisterForm />);

    fillValid();
    fireEvent.click(screen.getByRole("button", { name: "Daftar" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(bodies).toEqual([
      { name: "Budi Santoso", email: "budi@contoh.id", phone: "081234567890", password: "rahasia123" },
    ]);
  });

  it("menandai field email bila email sudah terdaftar", async () => {
    mockAuthEndpoint("register", () => authError(409, "EMAIL_ALREADY_REGISTERED", "Email sudah terdaftar"));
    renderWithProviders(<RegisterForm />);

    fillValid();
    fireEvent.click(screen.getByRole("button", { name: "Daftar" }));

    expect(await screen.findByText("Email sudah terdaftar")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true");
    expect(replace).not.toHaveBeenCalled();
  });
});

function fillValid() {
  fireEvent.change(screen.getByRole("textbox", { name: "Nama lengkap" }), { target: { value: "Budi Santoso" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "budi@contoh.id" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Nomor HP" }), { target: { value: "081234567890" } });
  fireEvent.change(screen.getByLabelText(/^Kata sandi/), { target: { value: "rahasia123" } });
  fireEvent.change(screen.getByLabelText(/^Konfirmasi kata sandi/), { target: { value: "rahasia123" } });
}
