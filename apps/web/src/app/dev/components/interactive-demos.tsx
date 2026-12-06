"use client";

// Demo interaktif untuk katalog /dev/components. Hanya diimpor oleh page.dev.tsx,
// sehingga ikut tidak ada di build produksi.
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal, type ModalSize } from "@/components/ui/modal";
import { useToast, type ToastVariant } from "@/components/ui/toast";

type ModalDemoKey = ModalSize | "footer" | "locked" | "long";

const sizes: ModalSize[] = ["sm", "md", "lg"];

export function ModalDemo() {
  const [active, setActive] = useState<ModalDemoKey | null>(null);
  const { toast } = useToast();
  const close = () => setActive(null);

  return (
    <div className="flex flex-wrap gap-3">
      {sizes.map((size) => (
        <Button key={size} variant="outline" onClick={() => setActive(size)}>
          Ukuran {size}
        </Button>
      ))}
      <Button variant="outline" onClick={() => setActive("footer")}>
        Dengan footer
      </Button>
      <Button variant="outline" onClick={() => setActive("locked")}>
        Backdrop tidak menutup
      </Button>
      <Button variant="outline" onClick={() => setActive("long")}>
        Konten panjang
      </Button>

      {sizes.map((size) => (
        <Modal
          key={size}
          open={active === size}
          onClose={close}
          size={size}
          title={`Modal ukuran ${size}`}
          description="Tutup lewat Esc, tombol tutup, atau klik backdrop."
        >
          <p className="text-sm">Fokus kembali ke tombol pemicu setelah modal ditutup.</p>
        </Modal>
      ))}

      <Modal
        open={active === "footer"}
        onClose={close}
        title="Batalkan pesanan?"
        description="Pesanan yang dibatalkan tidak dapat dikembalikan."
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                close();
                toast({ title: "Pesanan dibatalkan", variant: "success" });
              }}
            >
              Ya, batalkan
            </Button>
          </>
        }
      >
        <Input label="Alasan (opsional)" placeholder="Contoh: jadwal berubah" />
      </Modal>

      <Modal
        open={active === "locked"}
        onClose={close}
        closeOnBackdropClick={false}
        title="Klik backdrop diabaikan"
        description="Modal ini hanya bisa ditutup lewat Esc atau tombol."
      >
        <p className="text-sm">Cocok untuk form yang sayang kalau tertutup tidak sengaja.</p>
      </Modal>

      <Modal open={active === "long"} onClose={close} size="lg" title="Syarat dan ketentuan">
        <div className="space-y-4 text-sm">
          {Array.from({ length: 12 }, (_, index) => (
            <p key={index}>
              Paragraf {index + 1}. Konten di dalam modal bisa di-scroll, sementara halaman di belakangnya terkunci.
            </p>
          ))}
        </div>
      </Modal>
    </div>
  );
}

const toastExamples: { variant: ToastVariant; title: string; description: string }[] = [
  { variant: "info", title: "Info", description: "Jadwal provider diperbarui." },
  { variant: "success", title: "Berhasil", description: "Layanan berhasil disimpan." },
  { variant: "warning", title: "Peringatan", description: "Pesanan akan kedaluwarsa dalam 1 jam." },
  { variant: "error", title: "Gagal", description: "Pembayaran tidak dapat diproses." },
];

export function ToastDemo() {
  const { toast } = useToast();

  return (
    <div className="flex flex-wrap gap-3">
      {toastExamples.map((example) => (
        <Button key={example.variant} variant="outline" onClick={() => toast(example)}>
          {example.variant}
        </Button>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          toast({ title: "Tidak hilang sendiri", description: "Tutup lewat tombol.", duration: Infinity })
        }
      >
        Tanpa auto-dismiss
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          for (let index = 1; index <= 4; index += 1) {
            toast({ title: `Toast ke-${index}`, description: "Maksimal 3 tampil; yang terlama dibuang." });
          }
        }}
      >
        Kirim 4 sekaligus
      </Button>
    </div>
  );
}
