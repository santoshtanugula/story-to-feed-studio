import { describe, expect, it } from "vitest";
import {
  getCharacterCount,
  getInitial,
  getOverBy,
  getPostPreview,
  isBlank,
  isOverLimit,
  PREVIEW_LIMITS,
} from "./post";

describe("post helpers", () => {
  it("allows 3000 characters and flags 3001", () => {
    expect(isOverLimit("a".repeat(3000))).toBe(false);
    expect(isOverLimit("a".repeat(3001))).toBe(true);
  });
  it("counts Unicode characters without splitting emoji", () => {
    expect(getCharacterCount("Hi 👋")).toBe(4);
  });
  it("shows 210 characters before truncating", () => {
    expect(getPostPreview("a".repeat(210))).toEqual({ text: "a".repeat(210), truncated: false });
    expect(getPostPreview("a".repeat(211))).toEqual({ text: "a".repeat(210), truncated: true });
  });
  it("cuts the preview at the last whole word inside the limit", () => {
    const text = `${"word ".repeat(41)}management ends the post`;
    const preview = getPostPreview(text);
    expect(preview.truncated).toBe(true);
    expect(preview.text).toBe("word ".repeat(41).trimEnd());
    expect(text.startsWith(preview.text)).toBe(true);
  });
  it("keeps a word that ends exactly at the limit", () => {
    const text = `${"a".repeat(205)} word and more`;
    expect(getPostPreview(text).text).toBe(`${"a".repeat(205)} word`);
  });
  it("cuts mid-word when a whole-word cut would leave very little", () => {
    const text = `Short ${"x".repeat(400)}`;
    expect(getCharacterCount(getPostPreview(text).text)).toBe(210);
  });
  it("counts emoji as one character when cutting", () => {
    const text = `${"👋 ".repeat(120)}`;
    const preview = getPostPreview(text);
    expect(getCharacterCount(preview.text)).toBeLessThanOrEqual(210);
    expect(preview.text.endsWith("👋")).toBe(true);
  });
  it("shows only the first three lines while preserving line breaks", () => {
    expect(getPostPreview("One\nTwo\nThree\nFour")).toEqual({
      text: "One\nTwo\nThree",
      truncated: true,
    });
  });
  it("says how far over the limit a post is", () => {
    expect(getOverBy("a".repeat(3000))).toBe(0);
    expect(getOverBy("a".repeat(3050))).toBe(50);
    expect(getOverBy(`${"a".repeat(3000)}👋`)).toBe(1);
    expect(getOverBy("")).toBe(0);
  });
  it("treats spaces and blank lines as no post", () => {
    expect(isBlank("")).toBe(true);
    expect(isBlank("  \n\t \n")).toBe(true);
    expect(isBlank(" a ")).toBe(false);
  });
  it("handles an empty post and name", () => {
    expect(getPostPreview("")).toEqual({ text: "", truncated: false });
    expect(getInitial("  ")).toBe("Y");
    expect(getInitial("  Maya Chen")).toBe("M");
  });
});

describe("getPostPreview on a phone", () => {
  it("shows less than desktop does", () => {
    expect(PREVIEW_LIMITS.phone).toBeLessThan(PREVIEW_LIMITS.desktop);
  });
  it("allows 140 characters and cuts at 141", () => {
    expect(getPostPreview("a".repeat(140), "phone")).toEqual({
      text: "a".repeat(140),
      truncated: false,
    });
    expect(getPostPreview("a".repeat(141), "phone")).toEqual({
      text: "a".repeat(140),
      truncated: true,
    });
  });
  it("cuts a post that desktop shows in full", () => {
    const text = "word ".repeat(36).trim();
    expect(getCharacterCount(text)).toBe(179);
    expect(getPostPreview(text, "desktop")).toEqual({ text, truncated: false });
    const phone = getPostPreview(text, "phone");
    expect(phone.truncated).toBe(true);
    expect(phone.text).toBe("word ".repeat(28).trim());
  });
  it("cuts at a whole word", () => {
    const text = `${"a".repeat(135)} wording that runs on`;
    expect(getPostPreview(text, "phone").text).toBe("a".repeat(135));
  });
  it("still stops at three lines", () => {
    expect(getPostPreview("One\nTwo\nThree\nFour", "phone")).toEqual({
      text: "One\nTwo\nThree",
      truncated: true,
    });
  });
  it("does not split an emoji at the cut", () => {
    const preview = getPostPreview("👋".repeat(150), "phone");
    expect(getCharacterCount(preview.text)).toBe(140);
    expect(preview.text.endsWith("👋")).toBe(true);
  });
});
