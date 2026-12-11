/**
 * The draft is kept in the browser's local storage so a refresh does not lose
 * it. Nothing is sent anywhere. Storage can be missing or blocked (private
 * windows, strict settings), so every function fails quietly.
 */

export const DRAFT_KEY = "story-to-feed:draft:v1";

export interface Draft {
  name: string;
  post: string;
}

export const EMPTY_DRAFT: Draft = { name: "", post: "" };

type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "setItem" | "removeItem">;

/** The browser's local storage, or null where it is not available. */
export function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function isEmptyDraft(draft: Draft): boolean {
  return draft.name === "" && draft.post === "";
}

/** Turn whatever was stored into a draft; anything unreadable becomes an empty one. */
export function parseDraft(raw: string | null): Draft {
  if (!raw) return EMPTY_DRAFT;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return EMPTY_DRAFT;
    const { name, post } = value as Record<string, unknown>;
    return {
      name: typeof name === "string" ? name : "",
      post: typeof post === "string" ? post : "",
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function loadDraft(storage: ReadStorage | null): Draft {
  try {
    return parseDraft(storage?.getItem(DRAFT_KEY) ?? null);
  } catch {
    return EMPTY_DRAFT;
  }
}

/** Save the draft. An empty draft removes the entry. Returns false if nothing could be stored. */
export function saveDraft(storage: WriteStorage | null, draft: Draft): boolean {
  if (!storage) return false;
  try {
    if (isEmptyDraft(draft)) storage.removeItem(DRAFT_KEY);
    else storage.setItem(DRAFT_KEY, JSON.stringify({ name: draft.name, post: draft.post }));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(storage: WriteStorage | null): void {
  try {
    storage?.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear if storage is blocked.
  }
}
