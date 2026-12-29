import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils/cn";

import {
  fieldSizeClasses,
  getFieldClasses,
  getFieldDescription,
  type FieldShape,
  type FieldSize,
} from "./field-styles";

export type InputProps = Omit<ComponentProps<"input">, "size"> & {
  label: string;
  helperText?: string;
  /** Pesan error. Bila ada, menggantikan helperText dan menandai input aria-invalid. */
  error?: string;
  size?: FieldSize;
  shape?: FieldShape;
};

/**
 * Atribut native diteruskan ke `<input>`, termasuk `ref`, sehingga bisa dipakai
 * langsung dengan `{...register("nama")}` dari React Hook Form.
 * `className` diterapkan ke wrapper (untuk layout).
 */
export function Input({
  label,
  helperText,
  error,
  size = "md",
  shape,
  id,
  required,
  className,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const { messageId, describedBy } = getFieldDescription(inputId, {
    error,
    helperText,
    describedBy: ariaDescribedBy,
  });
  const message = error || helperText;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        )}
      </label>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(getFieldClasses(shape), fieldSizeClasses[size])}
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
