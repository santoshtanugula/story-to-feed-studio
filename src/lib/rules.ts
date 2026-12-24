/**
 * Writing rules: the settings a post is written and checked against.
 * Plain data, no AI. Every default can be changed by the writer.
 */

import { POST_LIMIT } from "./post";

/** LinkedIn rejects posts longer than this, so it is a wall, not a preference. */
export const LINKEDIN_MAX_CHARS = POST_LIMIT;

export type EmojiUse = "none" | "few" | "free";

export interface AvoidPhrase {
  /** What the writer sees. */
  text: string;
  /** How it is matched; defaults to the text as a whole phrase, any case. */
  pattern?: RegExp;
}

export interface WritingRules {
  lengthMin: number;
  lengthMax: number;
  hashtags: boolean;
  links: boolean;
  emoji: EmojiUse;
  /** Words and phrases the writer never wants in a post. */
  avoid: AvoidPhrase[];
  /** Names that must never appear, such as a current employer. */
  neverMention: string[];
}

/** Phrases that make a post read as generic or machine-written. */
export const STARTER_AVOID: AvoidPhrase[] = [
  { text: "leverage" },
  { text: "delve" },
  { text: "tapestry" },
  { text: "testament" },
  { text: "game-changer", pattern: /\bgame[- ]changer\b/i },
  { text: "thought leader" },
  { text: "in today's world", pattern: /\bin today['’]?s (fast-paced )?(world|landscape)\b/i },
  {
    text: "it's not just X, it's Y",
    pattern: /\bit['’]?s not just\b[^.!?\n]{1,80},\s*it['’]?s\b/i,
  },
  {
    text: "I'm excited / thrilled / humbled to",
    pattern: /\bi['’]?m (so |truly |incredibly )?(excited|thrilled|humbled) to\b/i,
  },
  { text: "at the end of the day" },
  { text: "let that sink in" },
  { text: "here's the thing", pattern: /\bhere['’]?s the thing\b/i },
  { text: "food for thought" },
];

export const DEFAULT_RULES: WritingRules = {
  lengthMin: 1200,
  lengthMax: 2000,
  hashtags: false,
  links: false,
  emoji: "few",
  avoid: STARTER_AVOID,
  neverMention: [],
};

const clampLength = (value: unknown, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(LINKEDIN_MAX_CHARS, Math.max(100, n)) : fallback;
};

/** Clean rules from storage or a form: out-of-range numbers are clamped, junk falls back to the defaults. */
export function normalizeRules(input: Partial<WritingRules> | undefined): WritingRules {
  const r = input ?? {};
  const lengthMin = clampLength(r.lengthMin, DEFAULT_RULES.lengthMin);
  const lengthMax = Math.max(lengthMin, clampLength(r.lengthMax, DEFAULT_RULES.lengthMax));
  return {
    lengthMin,
    lengthMax,
    hashtags: r.hashtags === true,
    links: r.links === true,
    emoji: r.emoji === "none" || r.emoji === "free" ? r.emoji : "few",
    avoid: Array.isArray(r.avoid)
      ? r.avoid.filter((a) => a && typeof a.text === "string" && a.text.trim())
      : DEFAULT_RULES.avoid,
    neverMention: Array.isArray(r.neverMention)
      ? r.neverMention.map((n) => String(n).trim()).filter(Boolean)
      : [],
  };
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Phones type a curly apostrophe and keyboards a straight one; a phrase matches either. */
const anyApostrophe = (s: string) => s.replace(/['’]/g, "['’]");

/** The regular expression a phrase is matched with. */
export function phrasePattern(phrase: AvoidPhrase): RegExp {
  return (
    phrase.pattern ??
    new RegExp(
      `(?<![\\p{L}\\p{N}])${anyApostrophe(escapeRegExp(phrase.text.trim()))}(?![\\p{L}\\p{N}])`,
      "iu",
    )
  );
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A phrase by its text: a starter phrase keeps its pattern, anything else is matched as written. */
export function toAvoidPhrase(text: string): AvoidPhrase {
  const clean = text.trim();
  return STARTER_AVOID.find((p) => sameText(p.text, clean)) ?? { text: clean };
}

/** Add a phrase to avoid. Blank text and phrases already listed change nothing. */
export function addAvoidPhrase(rules: WritingRules, text: string): WritingRules {
  if (!text.trim() || rules.avoid.some((p) => sameText(p.text, text))) return rules;
  return { ...rules, avoid: [...rules.avoid, toAvoidPhrase(text)] };
}

export function removeAvoidPhrase(rules: WritingRules, text: string): WritingRules {
  return { ...rules, avoid: rules.avoid.filter((p) => !sameText(p.text, text)) };
}

/** Add a name that must never appear. Blank text and names already listed change nothing. */
export function addNeverMention(rules: WritingRules, name: string): WritingRules {
  if (!name.trim() || rules.neverMention.some((n) => sameText(n, name))) return rules;
  return { ...rules, neverMention: [...rules.neverMention, name.trim()] };
}

export function removeNeverMention(rules: WritingRules, name: string): WritingRules {
  return { ...rules, neverMention: rules.neverMention.filter((n) => !sameText(n, name)) };
}

const emojiSummary: Record<EmojiUse, string> = {
  none: "no emoji",
  few: "a few emoji",
  free: "any emoji",
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The rules in a few words, for showing them without opening the settings. */
export function describeRules(rules: WritingRules): string[] {
  const parts = [
    `${rules.lengthMin.toLocaleString("en")}–${rules.lengthMax.toLocaleString("en")} characters`,
    rules.hashtags ? "hashtags allowed" : "no hashtags",
    rules.links ? "links allowed" : "no links",
    emojiSummary[rules.emoji],
    `${plural(rules.avoid.length, "phrase", "phrases")} avoided`,
  ];
  if (rules.neverMention.length > 0) {
    parts.push(`${plural(rules.neverMention.length, "name", "names")} never mentioned`);
  }
  return parts;
}
