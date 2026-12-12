import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyTheme,
  loadThemeChoice,
  parseThemeChoice,
  resolveTheme,
  saveThemeChoice,
  THEME_KEY,
  THEME_SCRIPT,
  type ThemeChoice,
} from "./theme";

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
};

const brokenStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("parseThemeChoice", () => {
  it("keeps light and dark", () => {
    expect(parseThemeChoice("light")).toBe("light");
    expect(parseThemeChoice("dark")).toBe("dark");
  });
  it.each([null, undefined, "", "system", "Dark", "blue", "{}"])(
    "follows the system for %j",
    (raw) => expect(parseThemeChoice(raw)).toBe("system"),
  );
});

describe("resolveTheme", () => {
  it("follows the system until a theme is picked", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("keeps the writer's pick whatever the system says", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("theme storage", () => {
  it("remembers a pick", () => {
    const storage = memoryStorage();
    expect(saveThemeChoice(storage, "dark")).toBe(true);
    expect(storage.data.get(THEME_KEY)).toBe("dark");
    expect(loadThemeChoice(storage)).toBe("dark");
  });
  it("stores nothing when following the system", () => {
    const storage = memoryStorage({ [THEME_KEY]: "dark" });
    saveThemeChoice(storage, "system");
    expect(storage.data.has(THEME_KEY)).toBe(false);
    expect(loadThemeChoice(storage)).toBe("system");
  });
  it("follows the system when storage is missing or blocked", () => {
    expect(loadThemeChoice(null)).toBe("system");
    expect(loadThemeChoice(brokenStorage)).toBe("system");
    expect(saveThemeChoice(null, "dark")).toBe(false);
    expect(saveThemeChoice(brokenStorage, "dark")).toBe(false);
  });
});

describe("applyTheme", () => {
  it("marks the page dark and back again", () => {
    const root = document.createElement("html");
    applyTheme(root, "dark");
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.style.colorScheme).toBe("dark");
    applyTheme(root, "light");
    expect(root.classList.contains("dark")).toBe(false);
    expect(root.style.colorScheme).toBe("light");
  });
});

describe("the script that runs before the page is drawn", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    applyTheme(document.documentElement, "light");
  });

  const run = (stored: string | null, systemDark: boolean) => {
    localStorage.clear();
    if (stored !== null) localStorage.setItem(THEME_KEY, stored);
    vi.stubGlobal("matchMedia", () => ({ matches: systemDark }));
    new Function(THEME_SCRIPT)();
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  };

  const cases: [string | null, boolean][] = [
    [null, false],
    [null, true],
    ["light", true],
    ["light", false],
    ["dark", false],
    ["dark", true],
    ["nonsense", true],
    ["nonsense", false],
  ];

  it.each(cases)("agrees with resolveTheme for stored %j, system dark %j", (stored, systemDark) => {
    const expected = resolveTheme(parseThemeChoice(stored) as ThemeChoice, systemDark);
    expect(run(stored, systemDark)).toBe(expected);
    expect(document.documentElement.style.colorScheme).toBe(expected);
  });

  it("leaves the page alone when the browser has no matchMedia", () => {
    localStorage.clear();
    vi.stubGlobal("matchMedia", undefined);
    expect(() => new Function(THEME_SCRIPT)()).not.toThrow();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("still follows the system when storage is blocked", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    new Function(THEME_SCRIPT)();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    vi.restoreAllMocks();
  });
});
