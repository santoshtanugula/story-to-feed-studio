import { describe, expect, it } from "vitest";
import { findFlagged, splitFlagged } from "./highlight";
import { DEFAULT_RULES, normalizeRules } from "./rules";

const rules = normalizeRules({ neverMention: ["Acme", "Acme Labs"] });
const texts = (text: string, r = rules) => splitFlagged(text, r).map((s) => [s.text, s.kind]);

describe("findFlagged", () => {
  it("finds nothing in a clean post", () => {
    expect(findFlagged("A quiet Tuesday at the office.", rules)).toEqual([]);
  });

  it("finds every occurrence of an avoided phrase, in any case", () => {
    const found = findFlagged("Leverage this. Then leverage that.", DEFAULT_RULES);
    expect(found.map((f) => [f.start, f.end, f.kind])).toEqual([
      [0, 8, "avoid"],
      [20, 28, "avoid"],
    ]);
  });

  it("uses a starter phrase's own pattern", () => {
    const [match] = findFlagged("A real game changer.", DEFAULT_RULES);
    expect(match).toMatchObject({ kind: "avoid", label: "game-changer" });
  });

  it("matches whole words only", () => {
    expect(findFlagged("We delved deep.", DEFAULT_RULES)).toEqual([]);
  });

  it("marks names as names and prefers the longer of two that overlap", () => {
    const found = findFlagged("I joined Acme Labs in May.", rules);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ start: 9, end: 18, kind: "name", label: "Acme Labs" });
  });

  it("prefers a name over an avoided phrase covering the same words", () => {
    const r = normalizeRules({ avoid: [{ text: "thought leader" }], neverMention: ["Leader"] });
    expect(findFlagged("A thought leader spoke.", r).map((f) => f.kind)).toEqual(["name"]);
  });
});

describe("splitFlagged", () => {
  it("returns one plain piece for a clean post", () => {
    expect(texts("Nothing to flag.")).toEqual([["Nothing to flag.", undefined]]);
  });

  it("splits the text around what was found and loses nothing", () => {
    const text = "We leverage data at Acme.\nFood for thought 👋";
    expect(texts(text)).toEqual([
      ["We ", undefined],
      ["leverage", "avoid"],
      [" data at ", undefined],
      ["Acme", "name"],
      [".\n", undefined],
      ["Food for thought", "avoid"],
      [" 👋", undefined],
    ]);
    expect(
      splitFlagged(text, rules)
        .map((s) => s.text)
        .join(""),
    ).toBe(text);
  });

  it("handles an empty post", () => {
    expect(splitFlagged("", rules)).toEqual([]);
  });
});
