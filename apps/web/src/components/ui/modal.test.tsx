import { fireEvent, render, screen, within } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";
import { Modal } from "./modal";

/** Pemicu yang bisa hilang saat modal ditutup, seperti tombol Hapus pada item yang dihapus. */
function RemovableTrigger({ withFallback }: { withFallback: boolean }) {
  const [open, setOpen] = useState(false);
  const [triggerShown, setTriggerShown] = useState(true);
  const fallbackRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={fallbackRef}>Tambah</Button>
      {triggerShown && <Button onClick={() => setOpen(true)}>Hapus</Button>}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Hapus?"
        returnFocusRef={withFallback ? fallbackRef : undefined}
        footer={
          <Button
            onClick={() => {
              setTriggerShown(false);
              setOpen(false);
            }}
          >
            Ya
          </Button>
        }
      />
    </>
  );
}

describe("Modal", () => {
  it("bernama sesuai title, dan Esc memanggil onClose tanpa menutup sendiri", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Hapus layanan?" description="Tindakan ini tidak dapat dibatalkan.">
        Isi modal
      </Modal>,
    );

    const dialog = screen.getByRole("dialog", { name: "Hapus layanan?" });
    expect(dialog).toHaveAccessibleDescription("Tindakan ini tidak dapat dibatalkan.");

    // Browser mengirim event `cancel` saat Esc ditekan pada dialog modal.
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute("open");
  });

  it("menampilkan error sebagai alert di dalam dialog", () => {
    render(
      <Modal open onClose={vi.fn()} title="Tambah layanan" error="Gagal menyimpan layanan. Server sibuk.">
        Isi
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Tambah layanan" });
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Gagal menyimpan layanan. Server sibuk.");
  });

  it("dismissible=false mengunci Esc, tombol tutup, backdrop, dan tutup paksa oleh browser", () => {
    const onClose = vi.fn();
    const modal = (dismissible: boolean) => (
      <Modal open onClose={onClose} title="Memproses" dismissible={dismissible}>
        Isi
      </Modal>
    );
    const { rerender } = render(modal(false));
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", { name: "Memproses" });
    const tryToClose = () => {
      fireEvent(dialog, new Event("cancel", { cancelable: true }));
      fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog);
    };

    tryToClose();
    // Chrome bisa menutup dialog tanpa event cancel saat Esc ditekan berulang.
    dialog.close();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute("open");

    rerender(modal(true));
    tryToClose();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("mengembalikan fokus ke pemicu saat ditutup", () => {
    render(<RemovableTrigger withFallback={false} />);
    const trigger = screen.getByRole("button", { name: "Hapus" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(trigger).toHaveFocus();
  });

  it("memindahkan fokus ke returnFocusRef bila pemicunya hilang", () => {
    render(<RemovableTrigger withFallback />);
    const trigger = screen.getByRole("button", { name: "Hapus" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Ya" }));
    expect(screen.queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah" })).toHaveFocus();
  });
});
