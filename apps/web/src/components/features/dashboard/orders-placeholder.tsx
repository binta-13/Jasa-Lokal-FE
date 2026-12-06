import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Halaman pesanan sementara (JK-29): order-service BE belum punya endpoint, jadi tidak ada
 * data yang ditampilkan. Ganti dengan daftar pesanan saat API order (JK-22) tersedia.
 */
export function OrdersPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">{title}</h1>
      <EmptyState
        title="Fitur pesanan segera tersedia"
        description={description}
        action={
          <Link href="/dashboard" className={buttonClassName({ variant: "outline", size: "sm" })}>
            Kembali ke ringkasan
          </Link>
        }
      />
    </div>
  );
}
