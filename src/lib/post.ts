export const POST_LIMIT = 3000;
export const PREVIEW_LIMIT = 210;

export function getCharacterCount(text: string): number {
  return Array.from(text).length;
}

export function isOverLimit(text: string): boolean {
  return getCharacterCount(text) > POST_LIMIT;
}

export function getInitial(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "Y";
}

export function getPostPreview(text: string): { text: string; truncated: boolean } {
  const firstLines = text.split("\n").slice(0, 3).join("\n");
  const preview = Array.from(firstLines).slice(0, PREVIEW_LIMIT).join("");
  return { text: preview, truncated: preview !== text };
}
