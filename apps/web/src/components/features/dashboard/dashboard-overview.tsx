"use client";

import Link from "next/link";

import { useMe } from "@/lib/api/auth";
import { useMyProvider } from "@/lib/api/provider";

import { OpeningHours } from "./opening-hours";
import { OverviewBoard, PILL, PILL_OUTLINE } from "./overview-board";
import { ProviderOrders } from "./provider-orders";

const panelClass = "min-w-0 space-y-4 rounded-3xl border-2 bg-background p-5";
const panelTitleClass = "text-xl font-extrabold tracking-tight";

export function DashboardOverview() {
  const me = useMe();
  const provider = useMyProvider();

  return (
    <div className="space-y-7">
      <OverviewBoard userName={me.data?.name ?? "…"} provider={provider} />
      {provider.data && <ProviderOrders verified={provider.data.verificationStatus === "VERIFIED"} />}
      {provider.data && <OpeningHours slots={provider.data.availability} />}

      {/* Selalu tampil, apa pun keadaan profil provider: provider juga bisa memesan jasa. */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="pesanan-title" className={panelClass}>
          <h2 id="pesanan-title" className={panelTitleClass}>
            Pesanan
          </h2>
          <p className="text-sm text-muted-foreground">Lihat status dan riwayat pesanan Anda.</p>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/dashboard/pesanan" className={PILL}>
              Lihat pesanan
            </Link>
            <Link href="/cari" className={PILL_OUTLINE}>
              Cari jasa
            </Link>
          </div>
        </section>

        <section aria-labelledby="akun-title" className={panelClass}>
          <h2 id="akun-title" className={panelTitleClass}>
            Akun
          </h2>
          {me.data && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Nama</dt>
              <dd className="wrap-anywhere">{me.data.name}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="break-all">{me.data.email}</dd>
              <dt className="text-muted-foreground">Nomor HP</dt>
              <dd>{me.data.phone ?? "-"}</dd>
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
