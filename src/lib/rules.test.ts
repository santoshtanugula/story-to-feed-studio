import { describe, expect, it } from "vitest";
import { DEFAULT_RULES, LINKEDIN_MAX_CHARS, normalizeRules, phrasePattern } from "./rules";

describe("normalizeRules", () => {
  it("falls back to the defaults for missing input", () => {
    expect(normalizeRules(undefined)).toEqual(DEFAULT_RULES);
  });

  it("clamps lengths to LinkedIn's limit and keeps max at or above min", () => {
    const r = normalizeRules({ lengthMin: 2500, lengthMax: 9000 });
    expect(r.lengthMin).toBe(2500);
    expect(r.lengthMax).toBe(LINKEDIN_MAX_CHARS);
    expect(normalizeRules({ lengthMin: 1500, lengthMax: 900 }).lengthMax).toBe(1500);
  });

  it("rejects unknown emoji settings and trims names", () => {
    const r = normalizeRules({ emoji: "lots" as never, neverMention: [" Acme ", ""] });
    expect(r.emoji).toBe("few");
    expect(r.neverMention).toEqual(["Acme"]);
  });
});

describe("phrasePattern", () => {
  it("matches whole words in any case", () => {
    expect(phrasePattern({ text: "leverage" }).test("We LEVERAGE it")).toBe(true);
    expect(phrasePattern({ text: "leverage" }).test("leveraged")).toBe(false);
  });

  it("escapes special characters in the writer's own phrases", () => {
    expect(phrasePattern({ text: "C++ (expert)" }).test("a C++ (expert) here")).toBe(true);
    expect(() => phrasePattern({ text: "C++ (expert)" })).not.toThrow();
  });
});
