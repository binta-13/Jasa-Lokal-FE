import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PriceTag } from "./price-tag";

describe("PriceTag", () => {
  it.each([
    ["FIXED", "Harga tetap"],
    ["HOURLY", "Per jam"],
  ] as const)("%s: harga dengan keterangan %s", (priceType, label) => {
    render(<PriceTag price={75000} priceType={priceType} />);
    expect(screen.getByText("Rp 75.000")).toHaveClass("text-2xl");
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("harga di atas batas form ditulis utuh dengan huruf lebih kecil", () => {
    render(<PriceTag price={999_999_999_999} priceType="FIXED" />);
    expect(screen.getByText("Rp 999.999.999.999")).toHaveClass("text-base");
  });

  it.each([
    [999_000, "Rp 999.000", "text-4xl"],
    [1_000_000, "Rp 1.000.000", "text-2xl"],
  ])("ukuran lg: %i ditulis dengan huruf yang muat di HP", (price, text, className) => {
    render(<PriceTag price={price} priceType="FIXED" size="lg" />);
    expect(screen.getByText(text)).toHaveClass(className);
  });
});
