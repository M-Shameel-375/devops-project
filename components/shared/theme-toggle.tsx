"use client"

import { Laptop, Moon, Sun } from "lucide-react"
import { motion } from "motion/react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { withViewTransition } from "@/components/shared/motion"
import { cn } from "@/lib/utils"

const OPTIONS = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Laptop },
]

const subscribe = () => () => {}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

  if (!mounted) {
    return <div aria-hidden="true" className="h-9 w-[6.25rem] rounded-lg border border-(--line)" />
  }

  return (
    <div
      aria-label="Colour theme"
      className="inline-grid h-9 auto-cols-[1.875rem] grid-flow-col rounded-lg border border-(--line) bg-(--surface) p-0.5"
      role="radiogroup"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          aria-checked={theme === value}
          aria-label={label}
          className={cn(
            "relative grid place-items-center rounded-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
            theme === value ? "text-(--on-primary-soft)" : "text-(--text-subtle) hover:text-(--text)",
          )}
          key={value}
          onClick={() => withViewTransition(() => setTheme(value))}
          role="radio"
          title={label}
          type="button"
        >
          {theme === value && (
            <motion.span
              className="absolute inset-0 rounded-md bg-(--primary-soft)"
              layoutId="theme-toggle-thumb"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
          <Icon className="relative" size={15} />
        </button>
      ))}
    </div>
  )
}
