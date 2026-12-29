// Style dan helper bersama untuk Input dan Select. Bukan komponen.

export type FieldSize = "sm" | "md" | "lg";

// text-base di mobile mencegah iOS zoom otomatis saat input difokus.
export const fieldSizeClasses: Record<FieldSize, string> = {
  sm: "h-8 px-2.5 text-base sm:text-sm",
  md: "h-10 px-3 text-base sm:text-sm",
  lg: "h-12 px-4 text-base",
};

export type FieldShape = "rounded" | "soft";

const fieldShapeClasses: Record<FieldShape, string> = {
  rounded: "rounded-md border",
  soft: "rounded-2xl border-2",
};

const commonClasses =
  "w-full border-input bg-background text-foreground ring-offset-background " +
  "placeholder:text-muted-foreground " +
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive";

export const getFieldClasses = (shape: FieldShape = "rounded") => `${commonClasses} ${fieldShapeClasses[shape]}`;

export const fieldBaseClasses = getFieldClasses();

/** Id elemen pesan, dan aria-describedby yang menunjuk pesan yang sedang tampil. */
export function getFieldDescription(
  fieldId: string,
  { error, helperText, describedBy }: { error?: string; helperText?: string; describedBy?: string },
) {
  const messageId = `${fieldId}-message`;
  const hasMessage = Boolean(error || helperText);
  const ids = [describedBy, hasMessage ? messageId : undefined].filter(Boolean).join(" ");
  return { messageId, describedBy: ids || undefined };
}
