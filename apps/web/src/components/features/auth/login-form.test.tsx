import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authError, authOk, mockAuthEndpoint, renderWithProviders } from "./auth-test-utils";
import { LoginForm } from "./login-form";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

function fillAndSubmit(email = "budi@contoh.id", password = "rahasia123") {
  fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^Kata sandi/), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
}

describe("LoginForm", () => {
  afterEach(() => {
    replace.mockClear();
    window.history.replaceState(null, "", "/");
  });

  it("menampilkan error per field saat kosong tanpa memanggil API", async () => {
    const bodies = mockAuthEndpoint("login", () => authOk());
    renderWithProviders(<LoginForm />);

    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
    expect(await screen.findByText("Email wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi wajib diisi")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true");
    expect(bodies).toHaveLength(0);
  });

  it("mengirim kredensial ke API lalu pindah ke dashboard", async () => {
    const bodies = mockAuthEndpoint("login", () => authOk());
    renderWithProviders(<LoginForm />);

    fillAndSubmit();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(bodies).toEqual([{ email: "budi@contoh.id", password: "rahasia123" }]);
  });

  it("kembali ke halaman asal dari ?next= setelah login", async () => {
    window.history.replaceState(null, "", "/login?next=%2Fdashboard%2Forders%3Fs%3D1");
    mockAuthEndpoint("login", () => authOk());
    renderWithProviders(<LoginForm />);

    fillAndSubmit();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard/orders?s=1"));
  });

  it("menampilkan pesan dari BE bila kredensial salah dan tetap di halaman", async () => {
    mockAuthEndpoint("login", () => authError(401, "INVALID_CREDENTIALS", "Email atau password salah"));
    renderWithProviders(<LoginForm />);

    fillAndSubmit("budi@contoh.id", "salah12345");

    expect(await screen.findByText("Email atau password salah")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
