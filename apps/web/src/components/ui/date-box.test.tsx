import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DateBox } from "./date-box";

describe("DateBox", () => {
  it("menampilkan hari, tanggal, dan bulan sebagai hiasan", () => {
    const { container } = render(<DateBox iso={new Date(2026, 11, 23, 10).toISOString()} />);
    expect(container.firstChild).toHaveTextContent("Rabu23Des");
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });

  it("tanggal tidak valid: tidak tampil, kecuali diminta sebagai tempat kosong", () => {
    const { container, rerender } = render(<DateBox iso="rusak" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<DateBox iso="rusak" placeholder />);
    expect(container.firstChild).toHaveTextContent("Hari?Bulan");
  });
});
