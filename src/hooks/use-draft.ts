import { useCallback, useEffect, useState } from "react";
import {
  browserStorage,
  clearDraft,
  EMPTY_DRAFT,
  loadDraft,
  saveDraft,
  type Draft,
} from "@/lib/draft";

/**
 * The name and post being written, kept in local storage between visits.
 * The saved draft is read after the first render so the server-rendered page
 * and the browser start from the same empty state.
 */
export function useDraft() {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    setDraft(loadDraft(browserStorage()));
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) saveDraft(browserStorage(), draft);
  }, [restored, draft]);

  const setName = useCallback((name: string) => setDraft((d) => ({ ...d, name })), []);
  const setPost = useCallback((post: string) => setDraft((d) => ({ ...d, post })), []);
  const clear = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    clearDraft(browserStorage());
  }, []);

  return { name: draft.name, post: draft.post, setName, setPost, clear };
}
