import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CardsSkeleton } from "./query-state";

describe("CardsSkeleton", () => {
  it("memakai dua kolom kecuali diberi susunan lain", () => {
    const { rerender } = render(<CardsSkeleton />);
    expect(screen.getByRole("status")).toHaveAttribute("class", "grid gap-4 md:grid-cols-2");
    rerender(<CardsSkeleton gridClassName="grid gap-4" />);
    expect(screen.getByRole("status")).toHaveAttribute("class", "grid gap-4");
  });
});
