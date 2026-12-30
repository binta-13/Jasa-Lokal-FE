"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotify } from "@/components/ui/use-notify";
import { useLogout, useMe } from "@/lib/api/auth";

/**
 * Nama user dan tombol Keluar: di bawah sidebar (desktop) atau di header (HP, nama baru tampil
 * mulai `sm`). Data dari cache GET /auth/me.
 */
export function UserMenu({ placement = "header" }: { placement?: "header" | "sidebar" }) {
  const inSidebar = placement === "sidebar";
  const me = useMe();
  const logoutMutation = useLogout();
  const router = useRouter();
  const notify = useNotify();

  const onLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error) {
      // Cookie sesi masih ada, jadi pengguna belum keluar: tetap di halaman agar bisa mengulang.
      notify.error("Gagal keluar. Anda masih masuk.", error);
      return;
    }
    router.replace("/login");
  };

  return (
    <div className={inSidebar ? "flex flex-col items-start" : "ml-auto flex min-w-0 items-center gap-1"}>
      {me.isPending ? (
        <Skeleton shape="text" className={inSidebar ? "mx-4 my-3 w-28" : "w-28"} />
      ) : me.data ? (
        <div className={inSidebar ? "max-w-full px-4 pb-1" : "hidden min-w-0 text-right sm:block"}>
          <p className="truncate text-sm font-semibold text-foreground">{me.data.name}</p>
          <p className="truncate text-xs text-muted-foreground">{me.data.email}</p>
        </div>
      ) : null}
      <Button
        variant="ghost"
        loading={logoutMutation.isPending}
        onClick={onLogout}
        className={inSidebar ? "min-h-12" : "-mr-4 min-h-11"}
      >
        <span className="font-bold">Keluar</span>
      </Button>
    </div>
  );
}
