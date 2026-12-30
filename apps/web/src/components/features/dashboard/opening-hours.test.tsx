import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OpeningHours } from "./opening-hours";

const slot = (dayOfWeek: number, startTime: string, endTime: string) => ({
  id: `${dayOfWeek}-${startTime}`,
  providerId: "p-1",
  dayOfWeek,
  startTime,
  endTime,
});

describe("OpeningHours", () => {
  it("menampilkan Senin sampai Minggu dengan semua rentang, terurut dari jam mulai", () => {
    render(<OpeningHours slots={[slot(1, "13:00", "17:00"), slot(0, "09:00", "11:00"), slot(1, "08:00", "12:00")]} />);

    const days = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(days).toEqual([
      "SenSenin08.00– sampai 12.0013.00– sampai 17.00",
      "SelSelasaTutup",
      "RabRabuTutup",
      "KamKamisTutup",
      "JumJumatTutup",
      "SabSabtuTutup",
      "MinMinggu09.00– sampai 11.00",
    ]);
    expect(screen.getByRole("link", { name: "Ubah jam buka" })).toHaveAttribute("href", "/dashboard/profil");
  });

  it("jadwal kosong tidak ditampilkan sebagai tutup setiap hari", () => {
    render(<OpeningHours slots={[]} />);
    expect(screen.getByText("Jam buka belum diatur.")).toBeInTheDocument();
    expect(screen.queryByText("Tutup")).not.toBeInTheDocument();
  });
});
