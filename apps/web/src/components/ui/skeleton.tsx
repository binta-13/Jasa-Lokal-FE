import type { ComponentProps } from "react";

import { cn } from "@/lib/utils/cn";

export type SkeletonShape = "rect" | "circle" | "text";

const shapeClasses: Record<SkeletonShape, string> = {
  rect: "rounded-md",
  circle: "rounded-full",
  text: "h-4 rounded-sm",
};

export type SkeletonProps = ComponentProps<"div"> & {
  shape?: SkeletonShape;
};

/**
 * Placeholder visual saat memuat. Ukuran diatur lewat className (mis. `h-24 w-full`).
 * Disembunyikan dari screen reader; container-nya sebaiknya `role="status"` + `aria-busy`
 * dengan teks sr-only (mis. "Memuat…"), bukan `aria-label` pada div generik.
 */
export function Skeleton({ shape = "rect", className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse bg-muted motion-reduce:animate-none", shapeClasses[shape], className)}
      {...props}
    />
  );
}
