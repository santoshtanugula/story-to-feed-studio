/**
 * Pre-post checks: what to fix before a post goes out. Plain logic, no AI,
 * so the same post always gets the same result.
 */
import { getCharacterCount } from "./post";
import { LINKEDIN_MAX_CHARS, phrasePattern, type WritingRules } from "./rules";

export type CheckStatus = "pass" | "warn" | "fail";

export interface Check {
  id: string;
  label: string;
  status: CheckStatus;
  detail?: string | undefined;
}

const HASHTAG = /(^|\s)#[\p{L}_][\p{L}\p{N}_]*/gu;
const LINK = /\b(https?:\/\/|www\.)\S+/gi;
const EMOJI = /\p{Extended_Pictographic}/gu;
const FIRST_PERSON = /\b(i|i'm|i've|i'd|i'll|me|my|mine|we|our|us)\b/i;

/** A paragraph longer than this is hard to read on a phone: about seven lines. */
export const PARAGRAPH_MAX = 300;

const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;

/** Lines written as "I", "my" or "we": each must be something that really happened. */
export function firstPersonLines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && FIRST_PERSON.test(l));
}

/** Paragraphs, split on blank lines, that run past the limit. Numbered from 1. */
export function longParagraphs(text: string): { number: number; length: number }[] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph, index) => ({ number: index + 1, length: getCharacterCount(paragraph.trim()) }))
    .filter((paragraph) => paragraph.length > PARAGRAPH_MAX);
}

const listNumbers = (numbers: number[]) =>
  numbers.length === 1
    ? String(numbers[0])
    : `${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`;

export function preflight(text: string, rules: WritingRules): Check[] {
  const post = text.trim();
  if (!post) return [];
  const checks: Check[] = [];
  // Count code points, as the editor's counter does, so an emoji is one character.
  const length = getCharacterCount(post);

  checks.push(
    length > LINKEDIN_MAX_CHARS
      ? {
          id: "limit",
          label: "Fits LinkedIn's limit",
          status: "fail",
          detail: `${length} of ${LINKEDIN_MAX_CHARS} characters. LinkedIn will refuse it.`,
        }
      : {
          id: "limit",
          label: "Fits LinkedIn's limit",
          status: "pass",
          detail: `${length} of ${LINKEDIN_MAX_CHARS} characters.`,
        },
  );

  const inRange = length >= rules.lengthMin && length <= rules.lengthMax;
  checks.push({
    id: "length",
    label: "Length you aimed for",
    status: inRange ? "pass" : "warn",
    detail: inRange
      ? `${length} characters, inside ${rules.lengthMin}–${rules.lengthMax}.`
      : length < rules.lengthMin
        ? `${rules.lengthMin - length} characters short of ${rules.lengthMin}.`
        : `${length - rules.lengthMax} characters over ${rules.lengthMax}.`,
  });

  const long = longParagraphs(post);
  checks.push({
    id: "paragraphs",
    label: "Easy to read on a phone",
    status: long.length ? "warn" : "pass",
    detail:
      long.length === 0
        ? undefined
        : long.length === 1
          ? `Paragraph ${long[0]?.number} runs to ${long[0]?.length} characters. Add a line break.`
          : `Paragraphs ${listNumbers(long.map((p) => p.number))} run past ${PARAGRAPH_MAX} characters. Add line breaks.`,
  });

  if (!rules.hashtags) {
    const n = count(post, HASHTAG);
    checks.push({
      id: "hashtags",
      label: "No hashtags",
      status: n ? "warn" : "pass",
      detail: n ? `${n} found.` : undefined,
    });
  }

  if (!rules.links) {
    const n = count(post, LINK);
    checks.push({
      id: "links",
      label: "No links in the post",
      status: n ? "warn" : "pass",
      detail: n
        ? `${n} found. Links in the body tend to cut reach; put them in the first comment.`
        : undefined,
    });
  }

  const emojis = count(post, EMOJI);
  if (rules.emoji === "none") {
    checks.push({
      id: "emoji",
      label: "No emojis",
      status: emojis ? "warn" : "pass",
      detail: emojis ? `${emojis} found.` : undefined,
    });
  } else if (rules.emoji === "few") {
    checks.push({
      id: "emoji",
      label: "Two emojis at most",
      status: emojis > 2 ? "warn" : "pass",
      detail: `${emojis} used.`,
    });
  }

  const hits = rules.avoid.filter((p) => phrasePattern(p).test(post)).map((p) => p.text);
  checks.push({
    id: "avoid",
    label: "None of your avoided phrases",
    status: hits.length ? "warn" : "pass",
    detail: hits.length ? `Found: ${hits.join(", ")}.` : undefined,
  });

  if (rules.neverMention.length) {
    const named = rules.neverMention.filter((n) => phrasePattern({ text: n }).test(post));
    checks.push({
      id: "names",
      label: "No names you never mention",
      status: named.length ? "fail" : "pass",
      detail: named.length ? `Found: ${named.join(", ")}.` : undefined,
    });
  }

  const mine = firstPersonLines(post);
  if (mine.length) {
    checks.push({
      id: "verify",
      label: 'Every "I" and "my" line is true',
      status: "warn",
      detail: `Check ${mine.length} line${mine.length === 1 ? "" : "s"} written in the first person really happened.`,
    });
  }

  return checks;
}

/** The worst status in a list: what the post's overall badge shows. */
export function overall(checks: Check[]): CheckStatus {
  if (checks.some((c) => c.status === "fail")) return "fail";
  if (checks.some((c) => c.status === "warn")) return "warn";
  return "pass";
}
