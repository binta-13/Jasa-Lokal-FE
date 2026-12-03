import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { Input } from "./input";

type FormValues = { email: string };

function EmailForm({ onSubmit, error }: { onSubmit: (values: FormValues) => void; error?: string }) {
  const { register, handleSubmit } = useForm<FormValues>();
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input label="Email" helperText="Kami tidak membagikan email Anda." error={error} {...register("email")} />
      <button type="submit">Kirim</button>
    </form>
  );
}

describe("Input", () => {
  it("terhubung ke label, bekerja dengan register() RHF, dan mengumumkan error", async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(<EmailForm onSubmit={onSubmit} />);

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAccessibleDescription("Kami tidak membagikan email Anda.");

    fireEvent.change(input, { target: { value: "budi@contoh.id" } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ email: "budi@contoh.id" }, expect.anything()));

    rerender(<EmailForm onSubmit={onSubmit} error="Format email tidak valid" />);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Format email tidak valid");
  });
});
