import type { ComponentProps, HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

export type CardVariant = "outline" | "elevated";

const variantClasses: Record<CardVariant, string> = {
  outline: "border bg-background",
  elevated: "bg-background shadow-md",
};

export type CardProps = HTMLAttributes<HTMLElement> & {
  /** Elemen semantik: `article` untuk item mandiri, `li` di dalam daftar. */
  as?: "div" | "article" | "section" | "li";
  variant?: CardVariant;
};

export function Card({ as: Component = "div", variant = "outline", className, ...props }: CardProps) {
  return (
    <Component
      className={cn("rounded-lg text-foreground", variantClasses[variant], className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5 p-4 sm:p-6", className)} {...props} />;
}

export type CardTitleProps = ComponentProps<"h3"> & {
  /** Sesuaikan dengan hierarki heading halaman. */
  as?: "h2" | "h3" | "h4";
};

export function CardTitle({ as: Heading = "h3", className, ...props }: CardTitleProps) {
  return <Heading className={cn("text-lg leading-tight font-semibold", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-4 pb-4 sm:px-6 sm:pb-6", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-2 px-4 pb-4 sm:px-6 sm:pb-6", className)} {...props} />;
}
