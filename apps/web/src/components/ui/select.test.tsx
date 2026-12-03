import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Select } from "./select";

const options = [
  { value: "jakarta", label: "Jakarta" },
  { value: "bandung", label: "Bandung" },
];

describe("Select", () => {
  it("terhubung ke label, menampilkan placeholder, dan mengumumkan error", () => {
    render(<Select label="Kota" placeholder="Pilih kota" options={options} error="Kota wajib dipilih" />);

    const select = screen.getByRole("combobox", { name: "Kota" });
    expect(select).toHaveValue("");
    expect(screen.getByRole("option", { name: "Pilih kota" })).toBeDisabled();
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Kota wajib dipilih");
  });
});
