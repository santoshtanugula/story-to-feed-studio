import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTheme } from "./use-theme";
import { THEME_KEY } from "@/lib/theme";

/** A stand-in for the system setting that can be flipped mid-test. */
function stubSystem(dark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const query = {
    matches: dark,
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
  };
  vi.stubGlobal("matchMedia", () => query);
  return {
    set(next: boolean) {
      query.matches = next;
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent));
    },
    listeners,
  };
}

const isDark = () => document.documentElement.classList.contains("dark");

describe("useTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("follows the system when nothing is saved", () => {
    stubSystem(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.choice).toBe("system");
    expect(result.current.theme).toBe("dark");
    expect(isDark()).toBe(true);
  });

  it("changes with the system while following it", () => {
    const system = stubSystem(false);
    const { result } = renderHook(() => useTheme());
    expect(isDark()).toBe(false);
    act(() => system.set(true));
    expect(result.current.theme).toBe("dark");
    expect(isDark()).toBe(true);
  });

  it("restores a saved pick over the system setting", () => {
    localStorage.setItem(THEME_KEY, "light");
    stubSystem(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.choice).toBe("light");
    expect(result.current.theme).toBe("light");
    expect(isDark()).toBe(false);
  });

  it("shows a saved dark pick on a light system", () => {
    localStorage.setItem(THEME_KEY, "dark");
    stubSystem(false);
    renderHook(() => useTheme());
    expect(isDark()).toBe(true);
  });

  it("never switches a dark page to light while the saved choice is being read", () => {
    // The head script has already painted dark for this writer.
    localStorage.setItem(THEME_KEY, "dark");
    document.documentElement.classList.add("dark");
    stubSystem(false);
    const toggle = vi.spyOn(document.documentElement.classList, "toggle");
    renderHook(() => useTheme());
    expect(toggle.mock.calls.every(([, force]) => force === true)).toBe(true);
    toggle.mockRestore();
  });

  it("applies and remembers a pick", () => {
    stubSystem(false);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setChoice("dark"));
    expect(result.current.theme).toBe("dark");
    expect(isDark()).toBe(true);
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
  });

  it("ignores the system once a theme is picked", () => {
    const system = stubSystem(false);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setChoice("light"));
    act(() => system.set(true));
    expect(result.current.theme).toBe("light");
    expect(isDark()).toBe(false);
  });

  it("goes back to the system setting and forgets the pick", () => {
    stubSystem(true);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setChoice("light"));
    expect(isDark()).toBe(false);
    act(() => result.current.setChoice("system"));
    expect(isDark()).toBe(true);
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it("stops listening when the page is left", () => {
    const system = stubSystem(false);
    const { unmount } = renderHook(() => useTheme());
    expect(system.listeners.size).toBe(1);
    unmount();
    expect(system.listeners.size).toBe(0);
  });

  it("works in a browser without matchMedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
    act(() => result.current.setChoice("dark"));
    expect(isDark()).toBe(true);
  });
});
