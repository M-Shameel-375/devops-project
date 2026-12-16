# AI

The AI assistant used in swap chats. How members use it, the limits and the providers are
explained in [docs/ai-assistant.md](../../docs/ai-assistant.md).

## Files

| File | Runs on | Holds |
|---|---|---|
| `ai.ts` | Both | Shapes and limits: `@ai` detection, private / shared visibility, `MAX_AI_QUESTION` (500) |
| `ai-client.ts` | Server | One client for OpenAI-compatible APIs, trying Gemini, then OpenRouter, then a custom provider |
| `ai-guard.ts` | Server | Checks before and after the AI, so its rules can't be talked away |
| `ai-server.ts` | Server | Admin settings (cached 30 seconds), daily limits, usage log, chat transcript, prompts |
| `ai-text.tsx` | Browser | Renders an AI answer |

## Rules for changing it

- **API keys stay on the server.** Only `ai.ts` and `ai-text.tsx` may be imported by browser code.
- **Never log questions or answers** in `ai_requests`. It's for counting usage only.
- **A refused question must cost nothing.** Run `screenQuestion` before calling the AI and
  only log successful requests against the daily limit.
- **Check every answer** with `checkAnswer` before anyone sees it.
- New guard patterns need a test in `tests/unit/ai-guard.test.ts`.

## Using it in Part 2

The AI tutor module (`modules/ai-tutor`) can reuse `ai-client.ts` for the provider fallback and
`ai-guard.ts` for the checks, with its own prompts and limits.
