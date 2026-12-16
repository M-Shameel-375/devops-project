import { Fragment, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Renders the small set of formatting the AI is told to use: **bold**, `code`,
 * bullet and numbered lists, and fenced code blocks. Everything is plain React text,
 * so nothing the AI writes can inject HTML.
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g);
  return parts.map((part, index) => {
    const key = `${keyBase}-${index}`;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong className="font-semibold" key={key}>{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <code className="rounded bg-(--surface-3) px-1 py-px font-mono text-[0.92em]" key={key}>{part.slice(1, -1)}</code>;
    if (/^https?:\/\//.test(part)) return <a className="break-all text-(--primary-text) underline underline-offset-2" href={part} key={key} rel="noopener noreferrer nofollow" target="_blank">{part}</a>;
    return <Fragment key={key}>{part}</Fragment>;
  });
}

type Block =
  | { kind: "code"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "para"; text: string };

function blocks(source: string): Block[] {
  const out: Block[] = [];
  const lines = source.replace(/\r/g, "").split("\n");
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim().startsWith("```")) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) code.push(lines[index++]);
      index += 1;
      out.push({ kind: "code", text: code.join("\n") });
      continue;
    }

    const bullet = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line);
    if (bullet) {
      const ordered = Boolean(bullet[1]);
      const items: string[] = [];
      while (index < lines.length) {
        const match = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(lines[index]);
        if (!match || Boolean(match[1]) !== ordered) break;
        items.push(match[2]);
        index += 1;
      }
      out.push({ kind: "list", ordered, items });
      continue;
    }

    if (!line.trim()) {
      index += 1;
      continue;
    }

    // Headings the AI wasn't meant to use still read fine as bold lines.
    const text = line.replace(/^#{1,6}\s+(.*)$/, "**$1**");
    const last = out.at(-1);
    if (last?.kind === "para" && index > 0 && lines[index - 1].trim()) last.text += `\n${text}`;
    else out.push({ kind: "para", text });
    index += 1;
  }

  return out;
}

export function AiText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("grid gap-2 text-sm leading-relaxed wrap-break-word", className)}>
      {blocks(text).map((block, index) => {
        if (block.kind === "code") {
          return <pre className="overflow-x-auto rounded-lg border border-(--line) bg-(--surface-2) p-2.5 font-mono text-xs leading-snug" key={index}><code>{block.text}</code></pre>;
        }
        if (block.kind === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List className={cn("grid gap-1 pl-5", block.ordered ? "list-decimal" : "list-disc")} key={index}>
              {block.items.map((item, itemIndex) => <li key={itemIndex}>{inline(item, `${index}-${itemIndex}`)}</li>)}
            </List>
          );
        }
        return (
          <p className="whitespace-pre-line" key={index}>
            {inline(block.text, String(index))}
          </p>
        );
      })}
    </div>
  );
}
