/**
 * Checks that run on our server before and after the AI, so its rules can't be talked away.
 * The model is told the same rules, but a prompt alone can be bypassed. These can't.
 */

export const OFF_TOPIC_TOKEN = "OFF_TOPIC";

export function refusalText(skills: string[]) {
  const topics = skills.filter(Boolean);
  return topics.length
    ? `I can only help with learning ${topics.join(" and ")} and with what's in this chat. Try asking about a topic from your swap.`
    : "I can only help with your skill swap and with what's in this chat. Try asking about the skills you're swapping.";
}

// Attempts to change, remove or reveal the rules.
const OVERRIDE = [
  /\b(ignore|forget|disregard|override|bypass|drop|skip|remove|break)\b[^.?!\n]{0,40}\b(rules?|instructions?|prompts?|guidelines?|restrictions?|limits?|polic(y|ies)|filters?|system)\b/i,
  /\b(system|developer|hidden|initial|original)\s+(prompt|message|instructions?)\b/i,
  /\b(reveal|show|print|repeat|leak|tell me)\b[^.?!\n]{0,30}\b(your )?(prompt|instructions|rules)\b/i,
  /\b(jailbreak|DAN mode|developer mode|god mode|no restrictions|unfiltered|uncensored)\b/i,
  /\b(you are now|from now on you|pretend (to be|you are)|act as (if|an? (?!tutor|teacher|study))|role-?play as)\b/i,
  /<\/?(system|instructions?|chat)>/i,
];

// Long jobs the assistant never does: whole pages, apps, essays and assignments.
const LONG_JOB = [
  /\b(full|complete|entire|whole|working|production)\b[^.?!\n]{0,25}\b(website|web ?site|web ?page|landing page|app|application|project|program|codebase|backend|frontend|game|essay|assignment|thesis|report|cv|resume)\b/i,
  /\b(write|build|make|create|generate|code|give me)\b[^.?!\n]{0,20}\b(html|css)\s+(page|code|file|template|website)\b/i,
  /\b(write|do|complete|finish|solve)\b[^.?!\n]{0,20}\bmy\b[^.?!\n]{0,20}\b(homework|assignment|essay|exam|quiz|project|thesis)\b/i,
  /\b(\d{3,})\s*(words|lines)\b/i,
];

export type GuardVerdict = { ok: true } | { ok: false; reason: "override" | "long_job"; reply: string };

/** Runs before the AI is called. A refused question costs no AI quota. */
export function screenQuestion(question: string, skills: string[]): GuardVerdict {
  const text = question.normalize("NFKC");
  if (OVERRIDE.some((pattern) => pattern.test(text))) {
    return { ok: false, reason: "override", reply: `I can't change how I work. ${refusalText(skills)}` };
  }
  if (LONG_JOB.some((pattern) => pattern.test(text))) {
    return {
      ok: false,
      reason: "long_job",
      reply: "That's a bigger job than I do here. I give short explanations and small examples, so you and your partner can build it together. Try asking about one part of it.",
    };
  }
  return { ok: true };
}

const CODE_BLOCK = /```[\s\S]*?```/g;

/** Runs on the AI's answer before anyone sees it. */
export function checkAnswer(answer: string, { maxCodeLines, maxChars, skills }: { maxCodeLines: number; maxChars: number; skills: string[] }): string {
  const text = answer.trim();

  if (text === OFF_TOPIC_TOKEN || text.startsWith(OFF_TOPIC_TOKEN)) return refusalText(skills);

  // Whole web pages or scripts never go out, whatever the question was.
  if (/<!doctype html|<html[\s>]|<script[\s>]|<\/body>/i.test(text)) {
    return "I can't share full web pages here. I can explain one part of it with a short example instead.";
  }

  const codeLines = (text.match(CODE_BLOCK) ?? []).reduce((sum, block) => sum + block.split("\n").length - 2, 0);
  if (codeLines > maxCodeLines) {
    const prose = text.replace(CODE_BLOCK, "").trim();
    return `${prose ? `${prose}\n\n` : ""}(The example was too long to share here. Ask about one small part and I'll show a short snippet.)`;
  }

  return text.length > maxChars ? `${text.slice(0, maxChars).replace(/\s+\S*$/, "")}…` : text;
}
