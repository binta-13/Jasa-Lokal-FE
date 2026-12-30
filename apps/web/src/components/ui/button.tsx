import type { ComponentProps } from "react";

import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "highlight" | "success";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonShape = "rounded" | "soft" | "pill";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline: "border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  highlight: "bg-sun text-sun-foreground hover:bg-sun/90",
  success: "bg-success text-success-foreground hover:bg-success-hover",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-base",
};

const shapeClasses: Record<ButtonShape, string> = {
  rounded: "rounded-md",
  soft: "rounded-2xl",
  pill: "rounded-full",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  /** Menampilkan spinner, menonaktifkan tombol, dan menjaga lebar tombol tetap. */
  loading?: boolean;
};

/**
 * Class tombol untuk elemen lain yang perlu tampil seperti tombol, mis. `<Link>`.
 * State disabled/loading hanya berlaku untuk `<Button>`.
 */
export function buttonClassName({
  variant = "primary",
  size = "md",
  shape = "rounded",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; shape?: ButtonShape; className?: string } = {}): string {
  return cn(
    "relative inline-flex items-center justify-center font-medium whitespace-nowrap",
    "ring-offset-background transition-colors",
    "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    shapeClasses[shape],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  shape = "rounded",
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClassName({ variant, size, shape, className })}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-4 animate-spin motion-reduce:animate-none"
          >
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
      )}
      {/* opacity-0, bukan invisible, agar label tetap terbaca screen reader saat loading. */}
      <span className={cn("inline-flex items-center gap-[inherit]", loading && "opacity-0")}>{children}</span>
    </button>
  );
}
