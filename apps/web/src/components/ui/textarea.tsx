import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils/cn";

import { getFieldClasses, getFieldDescription, type FieldShape } from "./field-styles";

export type TextareaProps = ComponentProps<"textarea"> & {
  label: string;
  helperText?: string;
  /** Pesan error. Bila ada, menggantikan helperText dan menandai field aria-invalid. */
  error?: string;
  shape?: FieldShape;
};

/** Pasangan multi-baris dari Input: API dan aksesibilitas sama, `ref` diteruskan. */
export function Textarea({
  label,
  helperText,
  error,
  shape,
  id,
  required,
  className,
  rows = 4,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const { messageId, describedBy } = getFieldDescription(fieldId, { error, helperText, describedBy: ariaDescribedBy });
  const message = error || helperText;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        )}
      </label>
      <textarea
        id={fieldId}
        required={required}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(getFieldClasses(shape), shape === "soft" ? "px-4 py-3 text-base" : "px-3 py-2 text-base sm:text-sm")}
        {...props}
      />
      {message && (
        <p id={messageId} className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {message}
        </p>
      )}
    </div>
  );
}
