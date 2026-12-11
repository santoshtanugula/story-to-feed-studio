import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DRAFT_KEY } from "@/lib/draft";
import { useDraft } from "./use-draft";

describe("useDraft", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts empty when nothing was saved", () => {
    const { result } = renderHook(() => useDraft());
    expect(result.current.name).toBe("");
    expect(result.current.post).toBe("");
  });

  it("restores a saved draft", () => {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: "Maya", post: "Saved post" }));
    const { result } = renderHook(() => useDraft());
    expect(result.current.name).toBe("Maya");
    expect(result.current.post).toBe("Saved post");
  });

  it("saves changes as they are made", () => {
    const { result } = renderHook(() => useDraft());
    act(() => result.current.setName("Maya"));
    act(() => result.current.setPost("A new post"));
    expect(JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? "{}")).toEqual({
      name: "Maya",
      post: "A new post",
    });
  });

  it("does not overwrite a saved draft before it is restored", () => {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: "Maya", post: "Saved post" }));
    renderHook(() => useDraft());
    expect(window.localStorage.getItem(DRAFT_KEY)).toContain("Saved post");
  });

  it("clears the draft from the page and from storage", () => {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: "Maya", post: "Saved post" }));
    const { result } = renderHook(() => useDraft());
    act(() => result.current.clear());
    expect(result.current.post).toBe("");
    expect(result.current.name).toBe("");
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  });
});
