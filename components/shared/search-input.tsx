
"use client";

import { Search, X } from "lucide-react";
import type { FormEvent } from "react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  buttonText?: string;
  className?: string;
  disabled?: boolean;
};

export function SearchInput({
  value,
  onChange,
  onSearch,
  placeholder = "Search...",
  ariaLabel = "Search",
  buttonText = "Search",
  className,
  disabled = false,
}: SearchInputProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch?.(value.trim());
  }

  return (
    <form
      className={cn(
        "relative mb-12 flex w-full max-w-3xl items-center",
        className
      )}
      onSubmit={handleSubmit}
    >
      <Search
        size={20}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      <Input
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 rounded-full pr-28 pl-10 shadow-sm"
      />

      {value && (
        <button
          type="button"
          aria-label="Clear search"
          disabled={disabled}
          onClick={() => onChange("")}
          className="absolute right-28 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
        >
          <X size={18} />
        </button>
      )}

      <Button
        type="submit"
        disabled={disabled}
        className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-4"
      >
        {buttonText}
      </Button>
    </form>
  );
}
