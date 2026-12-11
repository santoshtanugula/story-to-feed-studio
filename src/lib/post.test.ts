import { describe, expect, it } from "vitest";
import { getCharacterCount, getInitial, getPostPreview, isOverLimit } from "./post";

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
  it("shows only the first three lines while preserving line breaks", () => {
    expect(getPostPreview("One\nTwo\nThree\nFour")).toEqual({
      text: "One\nTwo\nThree",
      truncated: true,
    });
  });
  it("handles an empty post and name", () => {
    expect(getPostPreview("")).toEqual({ text: "", truncated: false });
    expect(getInitial("  ")).toBe("Y");
    expect(getInitial("  Maya Chen")).toBe("M");
  });
});
