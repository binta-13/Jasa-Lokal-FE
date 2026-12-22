import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dasbor",
};

// Placeholder untuk memverifikasi layout dasbor (JK-16). Isi ringkasan menyusul di tiket terkait.
export default function DashboardPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold text-foreground">Dasbor</h1>
      <p className="text-sm text-muted-foreground">Ringkasan aktivitas Anda akan tampil di sini.</p>
    </div>
  );
}
