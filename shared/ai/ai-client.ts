/**
 * One small client for OpenAI-compatible chat APIs, with automatic fallback.
 * Set any of these in .env.local (the order below is the order they're tried):
 *
 * - GEMINI_API_KEY: Google Gemini (free key from aistudio.google.com/apikey)
 * - OPENROUTER_API_KEY: OpenRouter, used as a backup
 * - AI_API_KEY with AI_BASE_URL: any other OpenAI-compatible provider
 *
 * GEMINI_MODELS and OPENROUTER_MODELS override the model lists (comma separated, first is preferred).
 * When a model is busy, retired or out of quota, the next model and then the next provider is tried.
 */

interface Provider {
  name: "gemini" | "openrouter" | "custom";
  baseUrl: string;
  apiKey: string;
  models: string[];
}

const list = (value: string | undefined, fallback: string[]) => {
  const items = (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  return items.length ? items : fallback;
};

// Free-tier models checked in November 2026. Older ones such as gemini-2.5-flash are retired for new keys.
const GEMINI_DEFAULTS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"];
const OPENROUTER_DEFAULTS = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3.5-lightning:free"];

function providers(): Provider[] {
  const out: Provider[] = [];
  if (process.env.GEMINI_API_KEY) {
    out.push({ name: "gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKey: process.env.GEMINI_API_KEY, models: list(process.env.GEMINI_MODELS ?? process.env.AI_MODEL, GEMINI_DEFAULTS) });
  }
  if (process.env.OPENROUTER_API_KEY) {
    out.push({ name: "openrouter", baseUrl: "https://openrouter.ai/api/v1", apiKey: process.env.OPENROUTER_API_KEY, models: list(process.env.OPENROUTER_MODELS, OPENROUTER_DEFAULTS) });
  }
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    out.push({ name: "custom", baseUrl: process.env.AI_BASE_URL.replace(/\/$/, ""), apiKey: process.env.AI_API_KEY, models: list(process.env.AI_MODEL, ["gpt-4o-mini"]) });
  }
  return out;
}

export function aiConfigured() {
  return providers().length > 0;
}

/** Safe to show admins: which provider and model are used first, never the key. */
export function aiProviderInfo() {
  const all = providers();
  if (!all.length) return null;
  const preferred = lastWorking && Date.now() - lastWorking.at < REMEMBER_MS ? lastWorking : null;
  return {
    provider: preferred?.provider ?? all[0].name,
    model: preferred?.model ?? all[0].models[0],
    backups: all.map((item) => `${item.name}: ${item.models.join(", ")}`),
  };
}

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiResult {
  text: string;
  model: string;
  promptTokens: number | null;
  completionTokens: number | null;
  latencyMs: number;
}

export class AiError extends Error {
  constructor(message: string, readonly userMessage: string, readonly status = 502) {
    super(message);
  }
}

const ATTEMPT_TIMEOUT_MS = 20_000;
const TOTAL_BUDGET_MS = 40_000;
const REMEMBER_MS = 5 * 60_000;

/** The model that answered last. It's tried first for a few minutes, which skips busy ones. */
let lastWorking: { provider: Provider["name"]; model: string; at: number } | null = null;

type Body = {
  model?: string;
  choices?: { message?: { content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string };
};

/** Gemini sends errors as an array, OpenAI-style APIs as an object. */
function errorText(raw: string) {
  try {
    const parsed = JSON.parse(raw) as Body | Body[];
    const body = Array.isArray(parsed) ? parsed[0] : parsed;
    return body?.error?.message?.slice(0, 200) ?? raw.slice(0, 200);
  } catch {
    return raw.slice(0, 200);
  }
}

async function attempt(provider: Provider, model: string, messages: AiMessage[], maxTokens: number, temperature: number, timeoutMs: number) {
  const started = Date.now();
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${provider.apiKey}`,
      "Content-Type": "application/json",
      // OpenRouter asks apps to name themselves. Other providers ignore these.
      "X-Title": "Skill-Verse",
      ...(process.env.NEXT_PUBLIC_SITE_URL ? { "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL } : {}),
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  const raw = await response.text();
  if (!response.ok) return { ok: false as const, status: response.status, detail: errorText(raw) };

  let body: Body | null = null;
  try {
    body = JSON.parse(raw) as Body;
  } catch {
    return { ok: false as const, status: 502, detail: "The reply wasn't JSON." };
  }
  const text = body?.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) return { ok: false as const, status: 502, detail: "Empty answer." };

  return {
    ok: true as const,
    result: { text, model: body?.model ?? model, promptTokens: body?.usage?.prompt_tokens ?? null, completionTokens: body?.usage?.completion_tokens ?? null, latencyMs: Date.now() - started },
  };
}

export async function completeChat(messages: AiMessage[], { maxTokens, temperature = 0.3 }: { maxTokens: number; temperature?: number }): Promise<AiResult> {
  const all = providers();
  if (!all.length) throw new AiError("No AI provider is configured.", "The AI assistant isn't set up yet.", 503);

  // Every provider and model in order, with the last one that worked moved to the front.
  const plan = all.flatMap((provider) => provider.models.map((model) => ({ provider, model })));
  if (lastWorking && Date.now() - lastWorking.at < REMEMBER_MS) {
    const index = plan.findIndex((item) => item.provider.name === lastWorking!.provider && item.model === lastWorking!.model);
    if (index > 0) plan.unshift(...plan.splice(index, 1));
  }

  const started = Date.now();
  const failures: string[] = [];
  let busy = false;

  const badKeys = new Set<Provider["name"]>();

  for (const { provider, model } of plan) {
    if (badKeys.has(provider.name)) continue;
    const left = TOTAL_BUDGET_MS - (Date.now() - started);
    if (left < 3000) break;
    try {
      const outcome = await attempt(provider, model, messages, maxTokens, temperature, Math.min(ATTEMPT_TIMEOUT_MS, left));
      if (outcome.ok) {
        lastWorking = { provider: provider.name, model, at: Date.now() };
        return { ...outcome.result, latencyMs: Date.now() - started };
      }
      failures.push(`${provider.name}/${model} ${outcome.status}: ${outcome.detail}`);
      if (outcome.status === 429 || outcome.status === 503) busy = true;
      // A wrong key won't work for any model of this provider, so skip to the next provider.
      if (outcome.status === 401 || outcome.status === 403) badKeys.add(provider.name);
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      failures.push(`${provider.name}/${model} ${timedOut ? "timed out" : String(error).slice(0, 120)}`);
      busy ||= timedOut;
    }
  }

  throw new AiError(
    `All AI models failed. ${failures.join(" | ")}`,
    busy ? "The AI is busy right now. Please try again in a minute." : "The AI couldn't answer this time. Please try again.",
    busy ? 429 : 502,
  );
}
