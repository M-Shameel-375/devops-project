interface DividerProps {
  text?: string;
}

export function Divider({ text = "or continue with" }: DividerProps) {
  return (
    <div className="flex items-center gap-3 text-[13px] text-(--text-subtle) before:flex-1 before:border-t before:border-(--line) after:flex-1 after:border-t after:border-(--line)">
      {text}
    </div>
  );
}
