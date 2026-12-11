import { describe, expect, it } from "vitest";
import { firstPersonLines, longParagraphs, overall, PARAGRAPH_MAX, preflight } from "./preflight";
import { DEFAULT_RULES, normalizeRules } from "./rules";

const statusOf = (text: string, id: string, rules = DEFAULT_RULES) =>
  preflight(text, rules).find((c) => c.id === id)?.status;

describe("preflight", () => {
  it("returns nothing for an empty post", () => {
    expect(preflight("   ", DEFAULT_RULES)).toEqual([]);
  });

  it("fails a post over LinkedIn's 3,000 characters", () => {
    expect(statusOf("a".repeat(3001), "limit")).toBe("fail");
    expect(statusOf("a".repeat(3000), "limit")).toBe("pass");
  });

  it("warns when the length is outside the writer's range", () => {
    expect(statusOf("a".repeat(500), "length")).toBe("warn");
    expect(statusOf("a".repeat(1500), "length")).toBe("pass");
  });

  it("flags hashtags and links only when the rules say no", () => {
    expect(statusOf("Shipped it. #career", "hashtags")).toBe("warn");
    expect(statusOf("Issue #42 is fixed", "hashtags")).toBe("pass");
    expect(statusOf("See https://example.com", "links")).toBe("warn");
    expect(
      preflight("#career", normalizeRules({ hashtags: true })).some((c) => c.id === "hashtags"),
    ).toBe(false);
  });

  it("counts emojis against the writer's setting", () => {
    expect(statusOf("Done 🎉🎉🎉", "emoji")).toBe("warn");
    expect(statusOf("Done 🎉", "emoji")).toBe("pass");
    expect(statusOf("Done 🎉", "emoji", normalizeRules({ emoji: "none" }))).toBe("warn");
  });

  it("names the avoided phrases it found", () => {
    const check = preflight("Let that sink in. We leverage data.", DEFAULT_RULES).find(
      (c) => c.id === "avoid",
    );
    expect(check?.status).toBe("warn");
    expect(check?.detail).toContain("leverage");
    expect(check?.detail).toContain("let that sink in");
  });

  it("fails a post that names someone on the never-mention list", () => {
    const rules = normalizeRules({ neverMention: ["Acme Corp"] });
    expect(statusOf("My years at acme corp taught me patience.", "names", rules)).toBe("fail");
    expect(statusOf("My years in consulting taught me patience.", "names", rules)).toBe("pass");
  });

  it("counts an emoji as one character, like the editor's counter", () => {
    expect(statusOf("a".repeat(2999) + "👋", "limit")).toBe("pass");
  });

  it("asks the writer to verify first-person lines", () => {
    expect(firstPersonLines("I quit in 2019.\nThe market was flat.\nMy manager laughed.")).toEqual([
      "I quit in 2019.",
      "My manager laughed.",
    ]);
    expect(statusOf("I quit in 2019.", "verify")).toBe("warn");
  });
});

describe("long paragraphs", () => {
  const short = "A short paragraph.";
  const long = "word ".repeat(70).trim();
  const detailOf = (text: string) =>
    preflight(text, DEFAULT_RULES).find((c) => c.id === "paragraphs")?.detail;

  it("finds none in a post of short paragraphs", () => {
    expect(longParagraphs(`${short}\n\n${short}`)).toEqual([]);
    expect(statusOf(`${short}\n\n${short}`, "paragraphs")).toBe("pass");
  });

  it("allows a paragraph of exactly the limit", () => {
    expect(longParagraphs("a".repeat(PARAGRAPH_MAX))).toEqual([]);
    expect(longParagraphs("a".repeat(PARAGRAPH_MAX + 1))).toEqual([
      { number: 1, length: PARAGRAPH_MAX + 1 },
    ]);
  });

  it("numbers paragraphs by blank lines and says which one is long", () => {
    const post = `${short}\n\n${long}\n\n\n${short}`;
    expect(longParagraphs(post)).toEqual([{ number: 2, length: 349 }]);
    expect(statusOf(post, "paragraphs")).toBe("warn");
    expect(detailOf(post)).toBe("Paragraph 2 runs to 349 characters. Add a line break.");
  });

  it("treats lines with no blank line between them as one paragraph", () => {
    const post = `${"a".repeat(200)}\n${"b".repeat(200)}`;
    expect(longParagraphs(post)).toEqual([{ number: 1, length: 401 }]);
  });

  it("lists several long paragraphs together", () => {
    const post = `${long}\n\n${short}\n\n${long}\n\n${long}`;
    expect(detailOf(post)).toBe("Paragraphs 1, 3 and 4 run past 300 characters. Add line breaks.");
  });

  it("counts an emoji as one character", () => {
    expect(longParagraphs("👋".repeat(PARAGRAPH_MAX))).toEqual([]);
  });
});

describe("overall", () => {
  it("is the worst status", () => {
    expect(
      overall([
        { id: "a", label: "", status: "pass" },
        { id: "b", label: "", status: "warn" },
      ]),
    ).toBe("warn");
    expect(
      overall([
        { id: "a", label: "", status: "fail" },
        { id: "b", label: "", status: "warn" },
      ]),
    ).toBe("fail");
    expect(overall([])).toBe("pass");
  });
});
