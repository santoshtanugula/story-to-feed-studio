/**
 * Light and dark. The page follows the system setting until the writer picks
 * one; the pick is kept in local storage. Storage can be missing or blocked,
 * so every function fails quietly.
 */

export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "story-to-feed:theme:v1";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "setItem" | "removeItem">;

/** Turn whatever was stored into a choice; anything else means follow the system. */
export function parseThemeChoice(raw: string | null | undefined): ThemeChoice {
  return raw === "light" || raw === "dark" ? raw : "system";
}

/** The theme to show for a choice, given whether the system is set to dark. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  if (choice === "system") return systemDark ? "dark" : "light";
  return choice;
}

export function loadThemeChoice(storage: ReadStorage | null): ThemeChoice {
  try {
    return parseThemeChoice(storage?.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

/** Remember the choice. Following the system is the default, so it is stored as nothing. */
export function saveThemeChoice(storage: WriteStorage | null, choice: ThemeChoice): boolean {
  if (!storage) return false;
  try {
    if (choice === "system") storage.removeItem(THEME_KEY);
    else storage.setItem(THEME_KEY, choice);
    return true;
  } catch {
    return false;
  }
}

/** Show a theme on the page. */
export function applyTheme(root: HTMLElement, theme: Theme): void {
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

/**
 * Runs in the page head before anything is drawn, so a writer who uses dark
 * never sees a flash of light. It repeats the rules above in plain script
 * because it runs before the app loads; `theme.test.ts` checks the two agree.
 */
export const THEME_SCRIPT = `(function(){try{var c=null;try{c=localStorage.getItem(${JSON.stringify(
  THEME_KEY,
)})}catch(e){}var d=c==="dark"||(c!=="light"&&matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
