/**
 * Where in a post the avoided phrases and never-mention names appear, so the
 * preview can point at them. Uses the same patterns as the checks.
 */
import { phrasePattern, type WritingRules } from "./rules";

export type FlagKind = "avoid" | "name";

export interface Flagged {
  /** Position in the text, in UTF-16 units as `String.prototype.slice` uses. */
  start: number;
  end: number;
  kind: FlagKind;
  /** The phrase or name as the writer listed it. */
  label: string;
}

export interface Segment {
  text: string;
  kind?: FlagKind | undefined;
  label?: string | undefined;
}

const everyMatch = (pattern: RegExp) =>
  new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);

function matchesOf(text: string, pattern: RegExp, kind: FlagKind, label: string): Flagged[] {
  const found: Flagged[] = [];
  for (const match of text.matchAll(everyMatch(pattern))) {
    if (match[0].length === 0) continue;
    found.push({ start: match.index, end: match.index + match[0].length, kind, label });
  }
  return found;
}

/**
 * Every flagged stretch of the text, in order and without overlaps. Where two
 * overlap, a name beats a phrase (it fails the post), then the longer one wins.
 */
export function findFlagged(text: string, rules: WritingRules): Flagged[] {
  const all = [
    ...rules.neverMention.flatMap((name) =>
      matchesOf(text, phrasePattern({ text: name }), "name", name),
    ),
    ...rules.avoid.flatMap((phrase) =>
      matchesOf(text, phrasePattern(phrase), "avoid", phrase.text),
    ),
  ];
  const byPriority = [...all].sort(
    (a, b) =>
      Number(b.kind === "name") - Number(a.kind === "name") ||
      b.end - b.start - (a.end - a.start) ||
      a.start - b.start,
  );
  const kept: Flagged[] = [];
  for (const candidate of byPriority) {
    if (kept.every((k) => candidate.end <= k.start || candidate.start >= k.end)) {
      kept.push(candidate);
    }
  }
  return kept.sort((a, b) => a.start - b.start);
}

/** The text cut into plain and flagged pieces, in order. Joined, they are the text. */
export function splitFlagged(text: string, rules: WritingRules): Segment[] {
  const segments: Segment[] = [];
  let position = 0;
  for (const flag of findFlagged(text, rules)) {
    if (flag.start > position) segments.push({ text: text.slice(position, flag.start) });
    segments.push({ text: text.slice(flag.start, flag.end), kind: flag.kind, label: flag.label });
    position = flag.end;
  }
  if (position < text.length) segments.push({ text: text.slice(position) });
  return segments;
}
