"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout, useMe } from "@/lib/api/auth";

/** Nama user dan tombol Keluar di header dasbor. Data dari cache GET /auth/me. */
export function UserMenu() {
  const me = useMe();
  const logoutMutation = useLogout();
  const router = useRouter();

  const onLogout = async () => {
    // Token lokal dan cache selalu dibersihkan walau BE gagal (lihat logout()), jadi tetap
    // ke /login tanpa pesan error.
    await logoutMutation.mutateAsync().catch(() => undefined);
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
