"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotify } from "@/components/ui/use-notify";
import { useLogout, useMe } from "@/lib/api/auth";

/** Nama user dan tombol Keluar di header dasbor. Data dari cache GET /auth/me. */
export function UserMenu() {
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
    <div className="ml-auto flex items-center gap-3">
      {me.isPending ? (
        <Skeleton shape="text" className="w-28" />
      ) : me.data ? (
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-foreground">{me.data.name}</p>
          <p className="text-xs text-muted-foreground">{me.data.email}</p>
        </div>
      ) : null}
      <Button variant="outline" size="sm" loading={logoutMutation.isPending} onClick={onLogout}>
        Keluar
      </Button>
    </div>
  );
}
