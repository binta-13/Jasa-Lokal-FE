import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";

import { API, fail, me, mockSession, ok, providerProfile, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ProviderProfilePage } from "./provider-profile-page";

describe("ProviderProfilePage", () => {
  it("mendaftarkan user jadi provider lalu menampilkan profilnya", async () => {
    let registered = false;
    const bodies: unknown[] = [];
    server.use(
      http.get(`${API}/auth/me`, () => ok(me)),
      http.get(`${API}/provider/me`, () =>
        registered ? ok(providerProfile) : fail(404, "PROVIDER_NOT_FOUND", "Profil provider belum tersedia"),
      ),
      http.post(`${API}/provider/apply`, async ({ request }) => {
        bodies.push(await request.json());
        registered = true;
        return ok(providerProfile, 201);
      }),
    );
    renderWithClient(<ProviderProfilePage />);

    expect(await screen.findByRole("heading", { name: "Jadi Provider" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Daftar jadi provider" }));
    expect(await screen.findByText("Nama tampilan minimal 3 karakter")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: /Nama tampilan/ }), { target: { value: "Budi Teknik" } });
    fireEvent.change(screen.getByRole("textbox", { name: /Kota/ }), { target: { value: "Bandung" } });
    fireEvent.click(screen.getByRole("button", { name: "Daftar jadi provider" }));

    expect(await screen.findByRole("heading", { name: "Profil Provider" })).toBeInTheDocument();
    expect(screen.getByText("Menunggu verifikasi")).toBeInTheDocument();
    expect(bodies).toEqual([{ displayName: "Budi Teknik", city: "Bandung" }]);
  });

  it("menyimpan jadwal dalam format BE dan menolak jam terbalik", async () => {
    mockSession({ provider: true });
    const bodies: unknown[] = [];
    server.use(
      http.put(`${API}/provider/me/availability`, async ({ request }) => {
        const body = await request.json();
        bodies.push(body);
        return ok(body);
      }),
    );
    renderWithClient(<ProviderProfilePage />);

    const jadwal = await screen.findByRole("region", { name: "Jadwal ketersediaan" });
    fireEvent.click(within(jadwal).getByRole("button", { name: "Tambah jadwal" }));

    const ends = within(jadwal).getAllByLabelText("Selesai");
    fireEvent.change(ends[1] as HTMLElement, { target: { value: "07:00" } });
    fireEvent.click(within(jadwal).getByRole("button", { name: "Simpan jadwal" }));
    expect(await within(jadwal).findByText("Jam selesai harus setelah jam mulai")).toBeInTheDocument();

    fireEvent.change(ends[1] as HTMLElement, { target: { value: "12:00" } });
    fireEvent.click(within(jadwal).getByRole("button", { name: "Simpan jadwal" }));

    await waitFor(() =>
      expect(bodies).toEqual([
        [
          { dayOfWeek: 1, startTime: "08:00", endTime: "17:00" },
          { dayOfWeek: 1, startTime: "08:00", endTime: "12:00" },
        ],
      ]),
    );
  });

it("tetap punya h1 saat memuat dan saat gagal", async () => {
    server.use(http.get(`${API}/provider/me`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk.")));
    renderWithClient(<ProviderProfilePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Profil Provider" })).toBeInTheDocument();
    expect(screen.getByText("Memuat…")).toBeInTheDocument();

    expect(await screen.findByText("Server sedang sibuk.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Profil Provider" })).toBeInTheDocument();
  });

  it("memberi nama tiap baris jadwal dan memindahkan fokus setelah baris dihapus", async () => {
    mockSession({ provider: true });
    renderWithClient(<ProviderProfilePage />);

    const jadwal = await screen.findByRole("region", { name: "Jadwal ketersediaan" });
    const tambah = within(jadwal).getByRole("button", { name: "Tambah jadwal" });
    fireEvent.click(tambah);

    // Label Hari/Mulai/Selesai berulang; grup memberi konteks baris.
    const baris2 = within(jadwal).getByRole("group", { name: "Jadwal 2" });
    expect(within(baris2).getByRole("combobox", { name: "Hari" })).toBeInTheDocument();

    // Hapus baris 1: baris 2 naik ke posisinya, fokus ke tombol Hapus-nya.
    fireEvent.click(within(jadwal).getByRole("button", { name: "Hapus jadwal 1" }));
    await waitFor(() => expect(within(jadwal).getByRole("button", { name: "Hapus jadwal 1" })).toHaveFocus());

    // Baris terakhir dihapus: fokus ke "Tambah jadwal".
    fireEvent.click(within(jadwal).getByRole("button", { name: "Hapus jadwal 1" }));
    await waitFor(() => expect(tambah).toHaveFocus());
    expect(within(jadwal).queryByRole("group")).not.toBeInTheDocument();
  });
});
  });
});
