import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";

import { API, fail, mockSession, ok, providerProfile, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ProviderProfilePage } from "./provider-profile-page";

const category = (n: number, name: string, slug: string) => ({ id: `40934aeb-47fa-4ca9-a36c-00000000000${n}`, name, slug });
const AC = category(1, "Servis AC", "servis-ac");
const TAMAN = category(2, "Taman", "taman");
const ELEKTRONIK = category(3, "Elektronik", "elektronik");
const UNSAVED = "Pratinjau ini memuat isian yang belum disimpan.";

async function setup(overrides: object = {}) {
  mockSession({ provider: true });
  server.use(
    http.get(`${API}/provider/me`, () => ok({ ...providerProfile, ...overrides })),
    http.get(`${API}/catalog/categories`, () => ok([TAMAN, AC, ELEKTRONIK].map((item) => ({ ...item, parentId: null })))),
  );
  renderWithClient(<ProviderProfilePage />);
  const region = await screen.findByRole("region", { name: "Lapak Anda di hasil pencarian" });
  await screen.findByRole("checkbox", { name: "Taman" });
  return { region, preview: within(region) };
}

const type = (name: RegExp, value: string) => fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
const toggle = (name: string) => fireEvent.click(screen.getByRole("checkbox", { name }));

describe("StallPreview", () => {
  it("mengikuti isian yang belum disimpan, tanpa tautan dan tanpa live region", async () => {
    const { region, preview } = await setup({ verificationStatus: "VERIFIED", ratingAvg: "4.9", ratingCount: 38 });
    expect(preview.getByText("Budi Teknik")).toBeInTheDocument();
    expect(preview.getByText("4,9")).toBeInTheDocument();
    expect(preview.queryByText(UNSAVED)).not.toBeInTheDocument();
    expect(preview.queryByText(/tampil di pencarian/)).not.toBeInTheDocument();

    type(/Nama tampilan/, "Citra Dingin");
    type(/Kota/, "Cimahi");
    type(/Bio/, "Cuci AC untuk kos.");
    expect(preview.getByText("Citra Dingin")).toBeInTheDocument();
    expect(preview.getByText("CD")).toBeInTheDocument();
    expect(preview.getByText("Cimahi · 38 ulasan")).toBeInTheDocument();
    expect(preview.getByText("Cuci AC untuk kos.")).toBeInTheDocument();
    expect(preview.getByText(UNSAVED)).toBeInTheDocument();

    expect(preview.queryByRole("link")).not.toBeInTheDocument();
    expect(region.closest("[aria-live], [role=status]") ?? region.querySelector("[aria-live], [role=status], [role=alert]")).toBeNull();

    // Kembali ke data tersimpan: keterangannya hilang.
    type(/Nama tampilan/, "Budi Teknik");
    type(/Kota/, "Bandung");
    type(/Bio/, "");
    expect(preview.queryByText(UNSAVED)).not.toBeInTheDocument();
  });

  it("warna panel mengikuti kategori pertama menurut abjad, bukan yang pertama dipilih", async () => {
    const { region, preview } = await setup({ categories: [TAMAN] });
    expect(region.querySelector(".bg-leaf")).toBeInTheDocument();

    toggle("Servis AC");
    expect(preview.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Servis AC", "Taman"]);
    expect(region.querySelector(".bg-sun")).toBeInTheDocument();
    expect(preview.getByText(UNSAVED)).toBeInTheDocument();

    toggle("Elektronik");
    expect(region.querySelector(".bg-navy")).toBeInTheDocument();

    ["Elektronik", "Servis AC", "Taman"].forEach(toggle);
    expect(region.querySelector(".bg-sky")).toBeInTheDocument();
    expect(preview.queryByRole("list")).not.toBeInTheDocument();
  });

  it("nama tanpa huruf memakai ikon kategori, nama kosong memakai teks contoh", async () => {
    const { region, preview } = await setup({ categories: [AC] });
    const icon = () => region.querySelector(".bg-sun svg");
    expect(icon()).not.toBeInTheDocument();
    type(/Nama tampilan/, "★★★");
    expect(preview.getByText("★★★")).toBeInTheDocument();
    expect(icon()).toBeInTheDocument();
    type(/Nama tampilan/, "  ");
    expect(preview.getByText("Nama tampilan")).toBeInTheDocument();
  });

  it.each([
    ["PENDING", "Lapak Anda belum tampil di pencarian karena masih ditinjau admin."],
    ["REJECTED", "Lapak Anda tidak tampil di pencarian karena pendaftaran ditolak."],
  ])("%s: menjelaskan lapak belum tampil", async (verificationStatus, reason) => {
    const { preview } = await setup({ verificationStatus });
    expect(preview.getByText(reason)).toBeInTheDocument();
  });

  it("Jadi Provider: pratinjau ikut isian, tanpa kategori dan jam buka", async () => {
    server.use(http.get(`${API}/provider/me`, () => fail(404, "PROVIDER_NOT_FOUND", "Belum ada")));
    renderWithClient(<ProviderProfilePage />);
    const preview = within(await screen.findByRole("region", { name: "Lapak Anda di hasil pencarian" }));
    expect(preview.queryByText(UNSAVED)).not.toBeInTheDocument();
    type(/Nama tampilan/, "Sari Bersih");
    expect(preview.getByText("SB")).toBeInTheDocument();
    expect(preview.getByText(UNSAVED)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Kategori|Jadwal/ })).not.toBeInTheDocument();
  });

  it("beberapa rentang pada hari yang sama tetap tersimpan", async () => {
    const slot = (startTime: string, endTime: string) => ({ dayOfWeek: 1, startTime, endTime });
    const slots = [slot("08:00", "12:00"), slot("13:00", "17:00")];
    const bodies: unknown[] = [];
    await setup({ availability: slots.map((item, index) => ({ ...item, id: `a-${index}`, providerId: "p-1" })) });
    server.use(
      http.put(`${API}/provider/me/availability`, async ({ request }) => {
        bodies.push(await request.json());
        return ok([]);
      }),
    );
    const jadwal = within(screen.getByRole("region", { name: "Jadwal ketersediaan" }));
    fireEvent.change(jadwal.getAllByLabelText("Selesai")[1]!, { target: { value: "18:00" } });
    fireEvent.click(jadwal.getByRole("button", { name: "Simpan jadwal" }));
    await waitFor(() => expect(bodies).toEqual([[slots[0], slot("13:00", "18:00")]]));
  });
});
