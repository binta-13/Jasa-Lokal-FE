import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ORDER_STATUSES, type OrderStatus } from "@/lib/api/order";
import { formatDateTime } from "@/lib/utils/format";

import { getTimelineSteps, OrderTimeline } from "./order-timeline";

const CREATED_AT = "2026-12-22T03:00:00.000Z";

/** [tahap selesai, tahap saat ini, tahap berikutnya] */
const EXPECTED: Record<OrderStatus, [string[], string, string[]]> = {
  PENDING_PAYMENT: [[], "Pesanan dibuat", ["Dibayar", "Diterima", "Dikerjakan", "Selesai", "Diulas"]],
  PAID: [["Pesanan dibuat"], "Dibayar", ["Diterima", "Dikerjakan", "Selesai", "Diulas"]],
  ACCEPTED: [["Pesanan dibuat", "Dibayar"], "Diterima", ["Dikerjakan", "Selesai", "Diulas"]],
  IN_PROGRESS: [["Pesanan dibuat", "Dibayar", "Diterima"], "Dikerjakan", ["Selesai", "Diulas"]],
  COMPLETED: [["Pesanan dibuat", "Dibayar", "Diterima", "Dikerjakan"], "Selesai", ["Diulas"]],
  REVIEWED: [["Pesanan dibuat", "Dibayar", "Diterima", "Dikerjakan", "Selesai"], "Diulas", []],
  REJECTED: [["Pesanan dibuat", "Dibayar"], "Ditolak", []],
  EXPIRED: [["Pesanan dibuat"], "Kedaluwarsa", []],
  CANCELLED: [["Pesanan dibuat"], "Dibatalkan", []],
};

describe("getTimelineSteps", () => {
  it.each(ORDER_STATUSES)("%s: urutan dan keadaan tahap", (status) => {
    const [done, current, upcoming] = EXPECTED[status];
    expect(getTimelineSteps(status)).toEqual([
      ...done.map((label) => ({ label, state: "done" })),
      { label: current, state: "current" },
      ...upcoming.map((label) => ({ label, state: "upcoming" })),
    ]);
  });

  it.each(["DISPUTED", "constructor", ""])("status tidak dikenal %j menghasilkan null", (status) => {
    expect(getTimelineSteps(status)).toBeNull();
  });
});

describe("OrderTimeline", () => {
  it.each(ORDER_STATUSES)("%s: satu tahap saat ini, dan waktu hanya di Pesanan dibuat", (status) => {
    const { container } = render(<OrderTimeline status={status} as="customer" createdAt={CREATED_AT} />);

    const list = within(screen.getByRole("region", { name: "Status pesanan" })).getByRole("list");
    expect(list.tagName).toBe("OL");
    const current = container.querySelectorAll("[aria-current]");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAttribute("aria-current", "step");
    expect(current[0]).toHaveTextContent(EXPECTED[status][1]);

    const times = container.querySelectorAll("time");
    expect(times).toHaveLength(1);
    expect(times[0]).toHaveAttribute("datetime", CREATED_AT);
    expect(times[0]).toHaveTextContent(formatDateTime(CREATED_AT));
    expect(within(list).getAllByRole("listitem")[0]).toContainElement(times[0] as HTMLElement);
  });

  it("keadaan tahap dibedakan lewat teks, bukan hanya warna", () => {
    render(<OrderTimeline status="PAID" as="customer" createdAt={CREATED_AT} />);
    const [created, paid, accepted] = screen.getAllByRole("listitem");
    expect(created).toHaveTextContent("Sudah dilalui");
    expect(within(paid!).getByText("Tahap saat ini")).not.toHaveClass("sr-only");
    expect(accepted).toHaveTextContent("Berikutnya");
  });

  it.each(ORDER_STATUSES)("%s: motor hanya untuk pesanan yang tidak berhenti", (status) => {
    const { container } = render(<OrderTimeline status={status} as="customer" createdAt={CREATED_AT} />);
    const stopped = ["REJECTED", "CANCELLED", "EXPIRED"].includes(status);
    const current = container.querySelector<HTMLElement>("[aria-current=step]")!;
    const motorbikes = container.querySelectorAll('svg[viewBox="0 0 130 76"]');

    expect(motorbikes).toHaveLength(stopped ? 0 : 1);
    if (!stopped) expect(current).toContainElement(motorbikes[0] as SVGElement);
    expect(within(current).getByText(stopped ? "Pesanan berhenti di sini" : "Tahap saat ini")).not.toHaveClass("sr-only");
    expect(within(current).queryByText(stopped ? "Tahap saat ini" : "Pesanan berhenti di sini")).not.toBeInTheDocument();
  });

  it("status tidak dikenal: tidak menampilkan apa pun, termasuk judulnya", () => {
    const { container } = render(<OrderTimeline status="DISPUTED" as="customer" createdAt={CREATED_AT} />);
    expect(container).toBeEmptyDOMElement();
  });
});
