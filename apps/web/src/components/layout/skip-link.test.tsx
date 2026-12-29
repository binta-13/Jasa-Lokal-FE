import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { buttonClassName } from "@/components/ui/button";

import { SkipLink } from "./skip-link";

const link = () => screen.getByRole("link", { name: "Lewati ke konten" });

describe("SkipLink", () => {
  it("menuju konten utama, atau target yang diberikan", () => {
    const { rerender } = render(<SkipLink />);
    expect(link()).toHaveAttribute("href", "#konten");
    rerender(<SkipLink targetId="hasil" />);
    expect(link()).toHaveAttribute("href", "#hasil");
  });

  it("tersembunyi secara visual tanpa class tombol yang mengalahkan sr-only", () => {
    render(<SkipLink />);
    expect(link()).toHaveClass("sr-only");
    const buttonClasses = buttonClassName().split(" ");
    expect([...link().classList].filter((name) => buttonClasses.includes(name))).toEqual([]);
  });
});
