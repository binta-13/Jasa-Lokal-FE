import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("disembunyikan dari screen reader dan menerima ukuran lewat className", () => {
    const { container } = render(<Skeleton shape="circle" className="size-10" />);

    const skeleton = container.firstElementChild;
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton).toHaveClass("rounded-full", "size-10");
  });
});
