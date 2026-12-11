import { describe, expect, it } from "vitest";
import {
  getCharacterCount,
  getInitial,
  getOverBy,
  getPostPreview,
  isBlank,
  isOverLimit,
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
