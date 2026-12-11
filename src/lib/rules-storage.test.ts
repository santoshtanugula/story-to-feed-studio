import { beforeEach, describe, expect, it } from "vitest";
import { preflight } from "./preflight";
import { addAvoidPhrase, addNeverMention, DEFAULT_RULES, normalizeRules } from "./rules";
import { clearRules, loadRules, parseRules, RULES_KEY, saveRules } from "./rules-storage";

describe("rules storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("loads the defaults when nothing was saved", () => {
    expect(loadRules(window.localStorage)).toEqual(DEFAULT_RULES);
  });

  it("saves rules and loads them back", () => {
    const rules = addNeverMention(
      addAvoidPhrase(normalizeRules({ lengthMin: 300, lengthMax: 900, hashtags: true }), "synergy"),
      "Acme",
    );
    expect(saveRules(window.localStorage, rules)).toBe(true);
    expect(loadRules(window.localStorage)).toEqual(rules);
  });

  it("gives starter phrases their patterns back after a reload", () => {
    saveRules(window.localStorage, DEFAULT_RULES);
    const loaded = loadRules(window.localStorage);
    const avoid = preflight("A real game changer for us.", loaded).find((c) => c.id === "avoid");
    expect(avoid?.status).toBe("warn");
  });

  it("keeps an emptied phrase list empty", () => {
    saveRules(window.localStorage, { ...DEFAULT_RULES, avoid: [] });
    expect(loadRules(window.localStorage).avoid).toEqual([]);
  });

  it("falls back to the defaults for anything unreadable", () => {
    expect(parseRules("not json")).toEqual(DEFAULT_RULES);
    expect(parseRules("[]")).toEqual(DEFAULT_RULES);
    expect(parseRules("null")).toEqual(DEFAULT_RULES);
  });

  it("repairs out-of-range and wrongly typed values", () => {
    const rules = parseRules(
      JSON.stringify({ lengthMin: 99999, emoji: "lots", avoid: [7, " delve ", ""], links: "yes" }),
    );
    expect(rules.lengthMin).toBe(3000);
    expect(rules.lengthMax).toBe(3000);
    expect(rules.emoji).toBe("few");
    expect(rules.links).toBe(false);
    expect(rules.avoid.map((p) => p.text)).toEqual(["delve"]);
  });

  it("fails quietly when storage is missing or blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadRules(null)).toEqual(DEFAULT_RULES);
    expect(loadRules(blocked)).toEqual(DEFAULT_RULES);
    expect(saveRules(null, DEFAULT_RULES)).toBe(false);
    expect(saveRules(blocked, DEFAULT_RULES)).toBe(false);
    expect(() => clearRules(blocked)).not.toThrow();
  });

  it("clears saved rules", () => {
    saveRules(window.localStorage, { ...DEFAULT_RULES, hashtags: true });
    clearRules(window.localStorage);
    expect(window.localStorage.getItem(RULES_KEY)).toBeNull();
  });
});
