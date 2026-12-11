import { beforeEach, describe, expect, it } from "vitest";
import {
  clearDraft,
  DRAFT_KEY,
  EMPTY_DRAFT,
  isEmptyDraft,
  loadDraft,
  parseDraft,
  saveDraft,
} from "./draft";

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

describe("draft storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("saves a draft and loads it back unchanged", () => {
    const draft = { name: "Maya Chen", post: "Line one\n\nLine two 👋" };
    expect(saveDraft(window.localStorage, draft)).toBe(true);
    expect(loadDraft(window.localStorage)).toEqual(draft);
  });

  it("loads an empty draft when nothing was saved", () => {
    expect(loadDraft(window.localStorage)).toEqual(EMPTY_DRAFT);
  });

  it("removes the entry when the draft is empty", () => {
    saveDraft(window.localStorage, { name: "Maya", post: "Hello" });
    saveDraft(window.localStorage, EMPTY_DRAFT);
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it("clears a saved draft", () => {
    saveDraft(window.localStorage, { name: "Maya", post: "Hello" });
    clearDraft(window.localStorage);
    expect(loadDraft(window.localStorage)).toEqual(EMPTY_DRAFT);
  });

  it("ignores stored values that are not a draft", () => {
    expect(parseDraft("not json")).toEqual(EMPTY_DRAFT);
    expect(parseDraft("null")).toEqual(EMPTY_DRAFT);
    expect(parseDraft('"text"')).toEqual(EMPTY_DRAFT);
    expect(parseDraft('{"name":7,"post":["x"]}')).toEqual(EMPTY_DRAFT);
    expect(parseDraft('{"post":"Kept"}')).toEqual({ name: "", post: "Kept" });
  });

  it("fails quietly when storage is missing or blocked", () => {
    expect(loadDraft(null)).toEqual(EMPTY_DRAFT);
    expect(loadDraft(blocked)).toEqual(EMPTY_DRAFT);
    expect(saveDraft(null, { name: "", post: "Hello" })).toBe(false);
    expect(saveDraft(blocked, { name: "", post: "Hello" })).toBe(false);
    expect(() => clearDraft(blocked)).not.toThrow();
  });

  it("does not store a draft that is only spaces", () => {
    saveDraft(window.localStorage, { name: "  ", post: " \n " });
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it("knows an empty draft from one with only a name", () => {
    expect(isEmptyDraft(EMPTY_DRAFT)).toBe(true);
    expect(isEmptyDraft({ name: " ", post: "\n" })).toBe(true);
    expect(isEmptyDraft({ name: "Maya", post: "" })).toBe(false);
  });
});
