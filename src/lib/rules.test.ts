import { describe, expect, it } from "vitest";
import {
  addAvoidPhrase,
  addNeverMention,
  DEFAULT_RULES,
  describeRules,
  LINKEDIN_MAX_CHARS,
  normalizeRules,
  phrasePattern,
  removeAvoidPhrase,
  removeNeverMention,
  toAvoidPhrase,
} from "./rules";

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
  it("matches a straight or a curly apostrophe, whichever was typed", () => {
    expect(phrasePattern({ text: "who's counting" }).test("Who’s counting?")).toBe(true);
    expect(phrasePattern({ text: "who’s counting" }).test("Who's counting?")).toBe(true);
    const starters = DEFAULT_RULES.avoid.map(phrasePattern);
    for (const line of ["Here’s the thing", "I’m thrilled to share", "In today’s world"]) {
      expect(
        starters.some((p) => p.test(line)),
        line,
      ).toBe(true);
    }
  });

  it("matches whole words in any case", () => {
    expect(phrasePattern({ text: "leverage" }).test("We LEVERAGE it")).toBe(true);
    expect(phrasePattern({ text: "leverage" }).test("leveraged")).toBe(false);
  });

  it("escapes special characters in the writer's own phrases", () => {
    expect(phrasePattern({ text: "C++ (expert)" }).test("a C++ (expert) here")).toBe(true);
    expect(() => phrasePattern({ text: "C++ (expert)" })).not.toThrow();
  });
});

describe("editing the phrase and name lists", () => {
  it("adds a new phrase, trimmed", () => {
    const rules = addAvoidPhrase(DEFAULT_RULES, "  synergy ");
    expect(rules.avoid.at(-1)).toEqual({ text: "synergy" });
    expect(rules.avoid).toHaveLength(DEFAULT_RULES.avoid.length + 1);
  });

  it("ignores blanks and phrases already listed, whatever the case", () => {
    expect(addAvoidPhrase(DEFAULT_RULES, "   ")).toBe(DEFAULT_RULES);
    expect(addAvoidPhrase(DEFAULT_RULES, "Leverage")).toBe(DEFAULT_RULES);
  });

  it("removes a phrase and leaves the rest", () => {
    const rules = removeAvoidPhrase(DEFAULT_RULES, "DELVE");
    expect(rules.avoid.some((p) => p.text === "delve")).toBe(false);
    expect(rules.avoid).toHaveLength(DEFAULT_RULES.avoid.length - 1);
  });

  it("gives a starter phrase its pattern when it is added back", () => {
    const without = removeAvoidPhrase(DEFAULT_RULES, "game-changer");
    const back = addAvoidPhrase(without, "Game-Changer");
    expect(phrasePattern(back.avoid.at(-1)!).test("a game changer")).toBe(true);
    expect(toAvoidPhrase("my own phrase")).toEqual({ text: "my own phrase" });
  });

  it("adds and removes names never to mention", () => {
    const added = addNeverMention(DEFAULT_RULES, " Acme ");
    expect(added.neverMention).toEqual(["Acme"]);
    expect(addNeverMention(added, "acme")).toBe(added);
    expect(addNeverMention(added, "")).toBe(added);
    expect(removeNeverMention(added, "ACME").neverMention).toEqual([]);
  });

  it("does not change the rules it was given", () => {
    const before = DEFAULT_RULES.avoid.length;
    addAvoidPhrase(DEFAULT_RULES, "synergy");
    removeAvoidPhrase(DEFAULT_RULES, "delve");
    expect(DEFAULT_RULES.avoid).toHaveLength(before);
  });
});

describe("describeRules", () => {
  it("sums up the defaults", () => {
    expect(describeRules(DEFAULT_RULES)).toEqual([
      "1,200–2,000 characters",
      "no hashtags",
      "no links",
      "a few emoji",
      "13 phrases avoided",
    ]);
  });

  it("reflects every changed setting and counts names without listing them", () => {
    const rules = normalizeRules({
      lengthMin: 300,
      lengthMax: 900,
      hashtags: true,
      links: true,
      emoji: "none",
      avoid: [{ text: "synergy" }],
      neverMention: ["Acme"],
    });
    expect(describeRules(rules)).toEqual([
      "300–900 characters",
      "hashtags allowed",
      "links allowed",
      "no emoji",
      "1 phrase avoided",
      "1 name never mentioned",
    ]);
  });
});
