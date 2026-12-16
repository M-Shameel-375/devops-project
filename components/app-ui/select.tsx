"use client";

import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

type Option = string | { value: string; label: string };

interface SelectProps {
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  /** Visible label above the button. */
  label?: string;
  /** Screen-reader name, when there is no visible label. */
  ariaLabel?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

const normalize = (option: Option) => (typeof option === "string" ? { value: option, label: option } : option);

/** The admin dropdown. The whole button reacts to hover and click. */
export function Select({ value, options, onChange, label, ariaLabel, size = "md", disabled, className }: SelectProps) {
  const items = options.map(normalize);
  const selectedIndex = Math.max(0, items.findIndex((item) => item.value === value));
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function toggle() {
    setActiveIndex(selectedIndex);
    setOpen((current) => !current);
  }

  function choose(index: number) {
    setOpen(false);
    if (items[index].value !== value) onChange(items[index].value);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        toggle();
      }
      return;
    }

    if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(items.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(activeIndex);
    }
  }

  return (
    <div className={cn("relative grid min-w-0 gap-1", className)} ref={rootRef}>
      {label && (
        <span className="text-[13px] font-semibold text-(--text-muted)" id={`${id}-label`}>
          {label}
        </span>
      )}

      <button
        aria-activedescendant={open ? `${id}-${activeIndex}` : undefined}
        aria-controls={open ? `${id}-list` : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-labelledby={label ? `${id}-label ${id}-value` : undefined}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-(--line-strong) bg-(--surface) pr-2 pl-3 text-left font-medium text-(--text) transition-colors duration-150 hover:border-(--text-subtle) hover:bg-(--surface-2) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow) focus-visible:outline-none active:bg-(--surface-3) disabled:pointer-events-none disabled:opacity-60",
          size === "sm" ? "h-9 text-[13px]" : "h-10 text-sm",
          open && "border-(--primary-solid) bg-(--surface-2)",
        )}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        role="combobox"
        type="button"
      >
        <span className="truncate" id={`${id}-value`}>
          {items[selectedIndex]?.label}
        </span>
        <ChevronDown className={cn("shrink-0 text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={15} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-full z-40 mt-1.5 grid max-h-60 w-full min-w-max gap-0.5 overflow-y-auto rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)"
            exit={{ opacity: 0, y: -4 }}
            id={`${id}-list`}
            initial={{ opacity: 0, y: -4 }}
            role="listbox"
            transition={{ duration: 0.14 }}
          >
            {items.map((item, index) => (
              <li
                aria-selected={item.value === value}
                className={cn(
                  "flex h-8.5 cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-100",
                  index === activeIndex && "bg-(--surface-2)",
                )}
                id={`${id}-${index}`}
                key={item.value}
                onClick={() => choose(index)}
                onMouseEnter={() => setActiveIndex(index)}
                role="option"
              >
                {item.label}
                {item.value === value && <Check className="text-(--primary-text)" size={14} strokeWidth={3} />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
