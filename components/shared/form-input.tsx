
"use client";

import { useId, type ReactNode } from "react";
import {
  useController,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

type FormInputProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  placeholder?: string;
  type?: string;
  description?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  iconPosition?: "left" | "right";
  className?: string;
  disabled?: boolean;
  autoComplete?: string;
};

export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = "text",
  description,
  leftIcon,
  rightIcon,
  iconPosition,
  className,
  disabled,
  autoComplete,
}: FormInputProps<T>) {
  const id = useId();

  const { field, fieldState } = useController<T>({
    control,
    name,
  });

  const startIcon =
    iconPosition === "right" ? undefined : leftIcon;

  const endIcon =
    iconPosition === "right" ? leftIcon : rightIcon;

  return (
    <Field className="gap-1.5" data-invalid={fieldState.invalid}>
      {label && (
        <FieldLabel className="text-sm font-semibold text-(--text)" htmlFor={id}>{label}</FieldLabel>
      )}

      <div className="relative">
        {startIcon && (
          <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
            {startIcon}
          </span>
        )}

        <Input
          {...field}
          id={id}
          type={type}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={fieldState.invalid}
          className={cn(
            startIcon && "pl-10",
            endIcon && "pr-10",
            className
          )}
        />

        {endIcon && (
          <span className="absolute right-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
            {endIcon}
          </span>
        )}
      </div>

      {description && (
        <FieldDescription>
          {description}
        </FieldDescription>
      )}

      {fieldState.error && (
        <FieldError className="animate-in text-[13px] text-(--danger) duration-200 fade-in slide-in-from-top-1" errors={[fieldState.error]} />
      )}
    </Field>
  );
}
