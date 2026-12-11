import { describe, expect, it, vi } from "vitest";
import { copyText } from "./clipboard";

describe("copyText", () => {
  it("copies the text exactly as written", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const text = "  Line one\n\nLine two 👋  ";
    expect(await copyText(text, { writeText })).toBe(true);
    expect(writeText).toHaveBeenCalledWith(text);
  });

  it("reports failure when the browser refuses", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    expect(await copyText("Hello", { writeText })).toBe(false);
  });

  it("reports failure when there is no clipboard", async () => {
    expect(await copyText("Hello", undefined)).toBe(false);
  });
});
