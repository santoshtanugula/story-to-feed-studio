import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { addNeverMention, DEFAULT_RULES } from "@/lib/rules";
import { RULES_KEY, serializeRules } from "@/lib/rules-storage";
import { useRules } from "./use-rules";

describe("useRules", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts from the defaults", () => {
    const { result } = renderHook(() => useRules());
    expect(result.current.rules).toEqual(DEFAULT_RULES);
  });

  it("restores saved rules", () => {
    window.localStorage.setItem(RULES_KEY, serializeRules({ ...DEFAULT_RULES, hashtags: true }));
    const { result } = renderHook(() => useRules());
    expect(result.current.rules.hashtags).toBe(true);
  });

  it("does not store the defaults", () => {
    renderHook(() => useRules());
    expect(window.localStorage.getItem(RULES_KEY)).toBeNull();
  });

  it("saves a change", () => {
    const { result } = renderHook(() => useRules());
    act(() => result.current.setRules((r) => addNeverMention(r, "Acme")));
    expect(result.current.rules.neverMention).toEqual(["Acme"]);
    expect(window.localStorage.getItem(RULES_KEY)).toContain("Acme");
  });

  it("cleans a change before keeping it", () => {
    const { result } = renderHook(() => useRules());
    act(() => result.current.setRules((r) => ({ ...r, lengthMin: 2500, lengthMax: 500 })));
    expect(result.current.rules.lengthMin).toBe(2500);
    expect(result.current.rules.lengthMax).toBe(2500);
  });

  it("resets to the defaults and forgets what was saved", () => {
    window.localStorage.setItem(RULES_KEY, serializeRules({ ...DEFAULT_RULES, links: true }));
    const { result } = renderHook(() => useRules());
    act(() => result.current.reset());
    expect(result.current.rules).toEqual(DEFAULT_RULES);
    expect(window.localStorage.getItem(RULES_KEY)).toBeNull();
  });
});
