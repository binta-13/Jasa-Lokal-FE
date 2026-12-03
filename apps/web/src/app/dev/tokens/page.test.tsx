import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import TokensPreviewPage from "./page.dev";

describe("TokensPreviewPage", () => {
  it("menampilkan pratinjau design token", () => {
    render(<TokensPreviewPage />);

    expect(screen.getByRole("heading", { level: 1, name: "JasaKita" })).toBeInTheDocument();
    for (const section of ["Warna", "Tipografi", "Radius", "Shadow"]) {
      expect(screen.getByRole("heading", { level: 2, name: section })).toBeInTheDocument();
    }
    expect(screen.getByText("primary")).toBeInTheDocument();
  });
});
