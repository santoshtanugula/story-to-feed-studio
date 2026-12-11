/**
 * Writing rules are kept in the browser's local storage. Phrases are stored
 * as plain text; a starter phrase gets its matching pattern back on load.
 */
import { DEFAULT_RULES, normalizeRules, toAvoidPhrase, type WritingRules } from "./rules";

export const RULES_KEY = "story-to-feed:rules:v1";

type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "setItem" | "removeItem">;

/** What is written to storage: the rules with phrases as text only. */
export function serializeRules(rules: WritingRules): string {
  return JSON.stringify({ ...rules, avoid: rules.avoid.map((p) => p.text) });
}

/** Turn whatever was stored into rules; anything unreadable becomes the defaults. */
export function parseRules(raw: string | null): WritingRules {
  if (!raw) return DEFAULT_RULES;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return DEFAULT_RULES;
    const { avoid, ...rest } = value as Omit<Partial<WritingRules>, "avoid"> & { avoid?: unknown };
    const texts = Array.isArray(avoid)
      ? (avoid as unknown[]).filter((t): t is string => typeof t === "string" && t.trim() !== "")
      : undefined;
    return normalizeRules({
      ...rest,
      avoid: texts ? texts.map(toAvoidPhrase) : DEFAULT_RULES.avoid,
    });
  } catch {
    return DEFAULT_RULES;
  }
}

export function loadRules(storage: ReadStorage | null): WritingRules {
  try {
    return parseRules(storage?.getItem(RULES_KEY) ?? null);
  } catch {
    return DEFAULT_RULES;
  }
}

/** Save the rules. Returns false if nothing could be stored. */
export function saveRules(storage: WriteStorage | null, rules: WritingRules): boolean {
  if (!storage) return false;
  try {
    storage.setItem(RULES_KEY, serializeRules(rules));
    return true;
  } catch {
    return false;
  }
}

export function clearRules(storage: WriteStorage | null): void {
  try {
    storage?.removeItem(RULES_KEY);
  } catch {
    // Nothing to clear if storage is blocked.
  }
}
