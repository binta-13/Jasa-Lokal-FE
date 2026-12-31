import { useEffect, useRef, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";
import { useNotify } from "@/components/ui/use-notify";
import type { CatalogService } from "@/lib/api/catalog";
import { cn } from "@/lib/utils/cn";

import { useActiveToggle } from "./use-active-toggle";

type ServiceCardProps = {
  service: CatalogService;
  categoryName: string;
  /** Id layanan yang sedang dipindah antarbagian. Kartu barunya mengambil fokus saat dipasang. */
  movingIdRef: RefObject<string | null>;
  onMoved: (title: HTMLElement) => void;
  onEdit: () => void;
  onDeactivate: () => void;
};

export function ServiceCard({ service, categoryName, movingIdRef, onMoved, onEdit, onDeactivate }: ServiceCardProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { run, isPending, buttonRef } = useActiveToggle();
  const notify = useNotify();

  useEffect(() => {
    if (movingIdRef.current !== service.id || !titleRef.current) return;
    movingIdRef.current = null;
    onMoved(titleRef.current);
    // Hanya saat dipasang: kartu dipasang ulang setiap kali berpindah bagian.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activate = () => {
    movingIdRef.current = service.id;
    void run(
      { id: service.id, isActive: true },
      () => notify.success("Layanan diaktifkan lagi"),
      (error) => {
        movingIdRef.current = null;
        notify.error("Gagal mengaktifkan layanan", error);
      },
    );
  };

  return (
    <li
      className={cn(
        "flex min-w-0 flex-col gap-3.5 rounded-3xl border-2 bg-background p-4 md:p-5.5",
        !service.isActive && "border-dashed border-input",
      )}
    >
      {!service.isActive && (
        <span className="self-start rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
          Nonaktif
        </span>
      )}
      <PriceTag price={service.price} priceType={service.priceType} />
      {/* tabIndex -1: tujuan fokus setelah kartu berpindah bagian. */}
      <h3
        ref={titleRef}
        tabIndex={-1}
        className="scroll-mt-24 rounded-sm text-xl leading-tight font-extrabold tracking-tight break-words focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        {service.title}
      </h3>
      <p className="line-clamp-3 text-sm break-words text-muted-foreground">{service.description}</p>
      <p className="text-sm font-bold break-words">{categoryName}</p>
      <div className="mt-auto flex gap-2.5">
        <Button size="lg" shape="pill" variant="outline" className="flex-1" onClick={onEdit}>
          Edit
        </Button>
        {service.isActive ? (
          <Button size="lg" shape="pill" variant="outline" className="flex-1" onClick={onDeactivate}>
            <span className="text-destructive">Nonaktifkan</span>
          </Button>
        ) : (
          <Button
            ref={buttonRef}
            size="lg"
            shape="pill"
            variant="secondary"
            className="flex-1"
            loading={isPending}
            onClick={activate}
          >
            Aktifkan lagi
          </Button>
        )}
      </div>
    </li>
  );
}
