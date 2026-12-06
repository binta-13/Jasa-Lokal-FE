import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./card";

describe("Card", () => {
  it("merender elemen semantik sesuai prop as beserta judul dan konten", () => {
    render(
      <Card as="article" aria-labelledby="card-title">
        <CardHeader>
          <CardTitle id="card-title">Servis AC</CardTitle>
          <CardDescription>Mulai Rp75.000</CardDescription>
        </CardHeader>
        <CardContent>Cuci dan isi freon.</CardContent>
      </Card>,
    );

    expect(screen.getByRole("article", { name: "Servis AC" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Servis AC" })).toBeInTheDocument();
    expect(screen.getByText("Cuci dan isi freon.")).toBeInTheDocument();
  });
});
