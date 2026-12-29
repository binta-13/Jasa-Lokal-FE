import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ToastProvider } from "@/components/ui/toast";

import { LoginForm } from "./login-form";

describe("LoginForm", () => {
  it("menampilkan error per field saat kosong, lalu memproses data yang valid", async () => {
    render(
      <ToastProvider>
        <LoginForm />
      </ToastProvider>,
    );

    const email = screen.getByRole("textbox", { name: "Email" });
    const password = screen.getByLabelText(/^Kata sandi/);

    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
    expect(await screen.findByText("Email wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi wajib diisi")).toBeInTheDocument();
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(email, { target: { value: "budi@contoh.id" } });
    fireEvent.change(password, { target: { value: "rahasia123" } });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByText("Belum terhubung ke server")).toBeInTheDocument();
    expect(email).not.toHaveAttribute("aria-invalid");
  });
});
