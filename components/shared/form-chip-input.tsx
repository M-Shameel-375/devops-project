
"use client";

import { useState, type KeyboardEvent } from "react";
import {
  useController,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

type FormChipInputProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

export function FormChipInput<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  placeholder = "Type and press Enter...",
  disabled,
  className,
}: FormChipInputProps<TFieldValues>) {
  const [draft, setDraft] = useState("");

  const { field, fieldState } = useController<TFieldValues>({
    control,
    name,
  });

  const chips: string[] = Array.isArray(field.value)
    ? field.value
    : [];

  function addChip() {
    const value = draft.trim();

    if (!value) return;

    if (
      chips.some(
        (chip) => chip.toLowerCase() === value.toLowerCase()
      )
    ) {
      setDraft("");
      return;
    }

    field.onChange([...chips, value]);
    setDraft("");
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addChip();
    }

    if (event.key === "Backspace" && !draft && chips.length) {
      field.onChange(chips.slice(0, -1));
    }
  }

  function removeChip(index: number) {
    field.onChange(chips.filter((_, i) => i !== index));
  }

  return (
    <Field data-invalid={fieldState.invalid}>
      {label && <FieldLabel>{label}</FieldLabel>}

      <div
        className={cn(
          "flex min-h-10 flex-wrap items-center gap-2 rounded-md border px-2 py-2",
          "focus-within:ring-2 focus-within:ring-ring",
          fieldState.invalid && "border-destructive",
          disabled && "opacity-50",
          className
        )}
      >
        {chips.map((chip, index) => (
          <span
            key={`${chip}-${index}`}
            className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-sm"
          >
            {chip}

            <button
              type="button"
              disabled={disabled}
              aria-label={`Remove ${chip}`}
              onClick={() => removeChip(index)}
              className="rounded-sm text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}

        <Input
          value={draft}
          disabled={disabled}
          placeholder={chips.length ? "" : placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={field.onBlur}
          className="h-7 min-w-28 flex-1 border-0 px-1 shadow-none focus-visible:ring-0"
        />
      </div>

      {fieldState.error && (
        <FieldError errors={[fieldState.error]} />
      )}
    </Field>
  );
}
