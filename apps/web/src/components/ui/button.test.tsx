import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button, buttonClassName } from "./button";

describe("Button", () => {
  it("saat loading: nonaktif, aria-busy, label tetap terbaca, klik diabaikan", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Simpan
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Simpan" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("type", "button");

    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shape mengganti sudut tombol, bukan menumpuk class yang bentrok", () => {
    // cn() tidak menyelesaikan konflik utility, jadi hanya satu class rounded-* yang boleh ada.
    const rounded = (className: string) => className.split(" ").filter((name) => name.startsWith("rounded"));

    expect(rounded(buttonClassName())).toEqual(["rounded-md"]);
    expect(rounded(buttonClassName({ shape: "pill" }))).toEqual(["rounded-full"]);
  });
});
