import { useCallback, useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import {
  applyTheme,
  DARK_QUERY,
  loadThemeChoice,
  resolveTheme,
  saveThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const systemQuery = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_QUERY)
    : null;

/**
 * The writer's light or dark choice. The saved choice is read after the first
 * render so the server-rendered page and the browser start the same; the
 * script in the page head has already painted the right theme by then.
 */
export function useTheme() {
  const [choice, setChoiceState] = useState<ThemeChoice>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    setChoiceState(loadThemeChoice(browserStorage()));
    setRestored(true);
    const query = systemQuery();
    if (!query) return;
    setSystemDark(query.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const theme = resolveTheme(choice, systemDark);

  // Nothing is applied before the saved choice is read: until then the page
  // keeps what the head script painted, so a dark page never flashes light.
  useEffect(() => {
    if (restored) applyTheme(document.documentElement, theme);
  }, [restored, theme]);

  const setChoice = useCallback((next: ThemeChoice) => {
    setChoiceState(next);
    saveThemeChoice(browserStorage(), next);
  }, []);

  return { choice, theme, setChoice };
}
