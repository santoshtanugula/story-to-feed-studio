export const POST_LIMIT = 3000;
export const PREVIEW_LIMIT = 210;

export function getCharacterCount(text: string): number {
  return Array.from(text).length;
}

/** How many characters past the limit a post is; 0 while it fits. */
export function getOverBy(text: string): number {
  return Math.max(0, getCharacterCount(text) - POST_LIMIT);
}

/** True when there is nothing to read: empty, or only spaces and line breaks. */
export function isBlank(text: string): boolean {
  return text.trim() === "";
}

export function isOverLimit(text: string): boolean {
  return getCharacterCount(text) > POST_LIMIT;
}

export function getInitial(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "Y";
}

/** A whole-word cut is used only if it keeps at least this share of the limit. */
const MIN_WORD_CUT_SHARE = 0.6;

/**
 * The part of a post shown in the feed before "see more": the first three
 * lines, cut at the last whole word inside the limit. A single very long word
 * is cut mid-word instead of leaving almost nothing.
 */
export function getPostPreview(text: string): { text: string; truncated: boolean } {
  const firstLines = text.split("\n").slice(0, 3).join("\n");
  const chars = Array.from(firstLines);
  if (chars.length <= PREVIEW_LIMIT) {
    return { text: firstLines, truncated: firstLines !== text };
  }
  const hardCut = chars.slice(0, PREVIEW_LIMIT).join("");
  const nextChar = chars[PREVIEW_LIMIT] ?? "";
  if (/\s/u.test(nextChar)) {
    return { text: hardCut.trimEnd(), truncated: true };
  }
  const wordCut = hardCut.replace(/\s+\S*$/u, "");
  const keepsEnough = getCharacterCount(wordCut) >= PREVIEW_LIMIT * MIN_WORD_CUT_SHARE;
  return { text: keepsEnough ? wordCut : hardCut, truncated: true };
}
