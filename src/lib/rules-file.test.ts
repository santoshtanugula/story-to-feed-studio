import { describe, expect, it } from "vitest";
import { exportRules, importRules, MAX_LIST_ITEMS, RULES_FILE_NAME } from "./rules-file";
import { DEFAULT_RULES, normalizeRules, toAvoidPhrase } from "./rules";

const custom = normalizeRules({
  lengthMin: 600,
  lengthMax: 900,
  hashtags: true,
  links: false,
  emoji: "none",
  avoid: [{ text: "synergy" }, toAvoidPhrase("game-changer")],
  neverMention: ["Acme"],
});

describe("exportRules", () => {
  it("writes a file that says what it is", () => {
    const file = JSON.parse(exportRules(custom));
    expect(file.app).toBe("story-to-feed-studio");
    expect(file.version).toBe(1);
    expect(RULES_FILE_NAME).toMatch(/\.json$/);
  });

  it("keeps phrases as plain text", () => {
    const file = JSON.parse(exportRules(custom));
    expect(file.rules.avoid).toEqual(["synergy", "game-changer"]);
    expect(file.rules.neverMention).toEqual(["Acme"]);
  });
});

describe("importRules", () => {
  it("reads back what was exported", () => {
    const result = importRules(exportRules(custom));
    expect(result).toEqual({ ok: true, rules: custom });
  });

  it("gives a starter phrase its pattern back", () => {
    const result = importRules(exportRules(custom));
    expect(result.ok && result.rules.avoid.at(1)?.pattern).toBeInstanceOf(RegExp);
  });

  it("accepts the rules without the wrapper", () => {
    const result = importRules(JSON.stringify({ lengthMin: 500, lengthMax: 700 }));
    expect(result.ok && result.rules.lengthMin).toBe(500);
    expect(result.ok && result.rules.avoid).toEqual(DEFAULT_RULES.avoid);
  });

  it("cleans values that are out of range or the wrong type", () => {
    const result = importRules(
      JSON.stringify({
        rules: {
          lengthMin: -5,
          lengthMax: 99999,
          hashtags: "yes",
          emoji: "lots",
          avoid: ["  ok  ", 7, "", null],
          neverMention: [" Acme ", ""],
        },
      }),
    );
    expect(result).toEqual({
      ok: true,
      rules: {
        lengthMin: 100,
        lengthMax: 3000,
        hashtags: false,
        links: false,
        emoji: "few",
        avoid: [{ text: "ok" }],
        neverMention: ["Acme"],
      },
    });
  });

  it("drops names that are not text", () => {
    const result = importRules(JSON.stringify({ neverMention: ["Acme", { a: 1 }, 5, null] }));
    expect(result.ok && result.rules.neverMention).toEqual(["Acme"]);
  });

  it("caps very long lists and very long entries", () => {
    const many = Array.from({ length: MAX_LIST_ITEMS + 50 }, (_, i) => `phrase ${i}`);
    const result = importRules(
      JSON.stringify({ avoid: [...many], neverMention: ["x".repeat(500)] }),
    );
    expect(result.ok && result.rules.avoid).toHaveLength(MAX_LIST_ITEMS);
    expect(result.ok && result.rules.neverMention[0]).toHaveLength(120);
  });

  it("removes repeated phrases and names", () => {
    const result = importRules(
      JSON.stringify({ avoid: ["Synergy", "synergy "], neverMention: ["Acme", "ACME"] }),
    );
    expect(result.ok && result.rules.avoid).toEqual([{ text: "Synergy" }]);
    expect(result.ok && result.rules.neverMention).toEqual(["Acme"]);
  });

  it.each([
    ["text that is not JSON", "not json"],
    ["an empty file", ""],
    ["a list", "[1, 2]"],
    ["a number", "42"],
    ["an object with none of the rules", JSON.stringify({ name: "someone else's file" })],
    ["a wrapper around something that is not rules", JSON.stringify({ rules: "nope" })],
  ])("refuses %s", (_, text) => {
    const result = importRules(text);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toMatch(/writing rules/);
  });

  it("refuses a file that is too large to be rules", () => {
    const result = importRules(JSON.stringify({ avoid: ["x".repeat(300_000)] }));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toMatch(/too large/);
  });
});
