import { useCallback, useEffect, useState } from "react";
import { DEFAULT_RULES, normalizeRules, type WritingRules } from "@/lib/rules";
import { clearRules, loadRules, saveRules } from "@/lib/rules-storage";
import { browserStorage } from "@/lib/storage";

/**
 * The writer's rules, kept in local storage between visits. Saved rules are
 * read after the first render so the server-rendered page and the browser
 * start from the same defaults.
 */
export function useRules() {
  const [rules, setRulesState] = useState<WritingRules>(DEFAULT_RULES);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    setRulesState(loadRules(browserStorage()));
    setRestored(true);
  }, []);

  // The defaults are never stored, so a writer who has changed nothing picks
  // up any later change to them.
  useEffect(() => {
    if (!restored) return;
    if (rules === DEFAULT_RULES) clearRules(browserStorage());
    else saveRules(browserStorage(), rules);
  }, [restored, rules]);

  /** Change the rules. Every change is cleaned, so stored rules are always valid. */
  const setRules = useCallback(
    (update: (current: WritingRules) => WritingRules) =>
      setRulesState((current) => normalizeRules(update(current))),
    [],
  );

  const reset = useCallback(() => setRulesState(DEFAULT_RULES), []);

  return { rules, setRules, reset };
}
