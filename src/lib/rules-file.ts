/**
 * Writing rules as a file, so a writer can carry them from one browser to
 * another. A file is untrusted input: everything read from it is cleaned, and
 * anything that is not a rules file is refused with a reason.
 */
import { DEFAULT_RULES, normalizeRules, toAvoidPhrase, type WritingRules } from "./rules";
import { serializeRules } from "./rules-storage";

export const RULES_FILE_NAME = "writing-rules.json";

/** Larger than any real rules file; anything bigger is not read. */
export const MAX_FILE_CHARS = 200_000;
export const MAX_LIST_ITEMS = 200;
const MAX_ITEM_CHARS = 120;

const RULE_KEYS = [
  "lengthMin",
  "lengthMax",
  "hashtags",
  "links",
  "emoji",
  "avoid",
  "neverMention",
] as const;

export type ImportResult = { ok: true; rules: WritingRules } | { ok: false; reason: string };

/** The rules as the text of a file, with phrases as plain text. */
export function exportRules(rules: WritingRules): string {
  const file = {
    app: "story-to-feed-studio",
    version: 1,
    rules: JSON.parse(serializeRules(rules)),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The texts in a list: trimmed, shortened, without blanks or repeats. Undefined if it is not a list. */
function cleanList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const texts: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const text = Array.from(item.trim()).slice(0, MAX_ITEM_CHARS).join("");
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    texts.push(text);
    if (texts.length === MAX_LIST_ITEMS) break;
  }
  return texts;
}

const NOT_RULES = "That file does not hold writing rules.";

/** Read rules from the text of a file. Fields that are missing or invalid fall back to the defaults. */
export function importRules(text: string): ImportResult {
  if (text.length > MAX_FILE_CHARS) {
    return { ok: false, reason: "That file is too large to hold writing rules." };
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: NOT_RULES };
  }
  const source: unknown = isRecord(value) && "rules" in value ? value["rules"] : value;
  if (!isRecord(source) || !RULE_KEYS.some((key) => key in source)) {
    return { ok: false, reason: NOT_RULES };
  }
  const avoid = cleanList(source["avoid"]);
  return {
    ok: true,
    rules: normalizeRules({
      ...(source as Partial<WritingRules>),
      avoid: avoid ? avoid.map(toAvoidPhrase) : DEFAULT_RULES.avoid,
      neverMention: cleanList(source["neverMention"]) ?? [],
    }),
  };
}
