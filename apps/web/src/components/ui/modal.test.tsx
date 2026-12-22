import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Modal } from "./modal";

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
});
