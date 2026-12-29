import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils/cn";

import {
  fieldSizeClasses,
  getFieldClasses,
  getFieldDescription,
  type FieldShape,
  type FieldSize,
} from "./field-styles";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = Omit<ComponentProps<"select">, "size" | "children" | "multiple"> & {
  label: string;
  options: SelectOption[];
  /** Opsi kosong yang tampil sebelum pengguna memilih. */
  placeholder?: string;
  helperText?: string;
  /** Pesan error. Bila ada, menggantikan helperText dan menandai select aria-invalid. */
  error?: string;
  size?: FieldSize;
  shape?: FieldShape;
};

/**
 * `<select>` native: aksesibilitas, keyboard, dan picker mobile dari browser.
 * Atribut native diteruskan ke `<select>`, termasuk `ref`, sehingga kompatibel
 * dengan `{...register("nama")}`. `className` diterapkan ke wrapper.
 */
export function Select({
  label,
  options,
  placeholder,
  helperText,
  error,
  size = "md",
  shape,
  id,
  required,
  className,
  value,
  defaultValue,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const { messageId, describedBy } = getFieldDescription(selectId, {
    error,
    helperText,
    describedBy: ariaDescribedBy,
  });
  const message = error || helperText;

  // Tanpa ini browser otomatis memilih opsi pertama yang aktif, sehingga
  // placeholder (yang disabled) tidak pernah tampil.
  const resolvedDefaultValue =
    value === undefined && defaultValue === undefined && placeholder !== undefined ? "" : defaultValue;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={selectId} className="text-sm font-medium text-foreground">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        )}
      </label>
      <div className="relative">
        <select
          id={selectId}
          required={required}
          value={value}
          defaultValue={resolvedDefaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(getFieldClasses(shape), fieldSizeClasses[size], "appearance-none pr-10")}
          {...props}
        >
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      {message && (
        <p id={messageId} className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {message}
        </p>
      )}
    </div>
  );
}
