import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ToastProvider } from "@/components/ui/toast";

import { RegisterForm } from "./register-form";

describe("RegisterForm", () => {
  it("memvalidasi format nomor HP dan kecocokan konfirmasi kata sandi", async () => {
    render(
      <ToastProvider>
        <RegisterForm />
      </ToastProvider>,
    );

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
});
