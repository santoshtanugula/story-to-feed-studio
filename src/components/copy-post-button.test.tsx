import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyPostButton } from "./copy-post-button";

function stubClipboard(writeText: (text: string) => Promise<void>) {
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
}

const click = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button"));
  });
};

describe("CopyPostButton", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("is disabled until there is something to copy", () => {
    render(<CopyPostButton post="" />);
    expect(screen.getByRole("button", { name: "Copy post" })).toBeDisabled();
  });

  it("copies the post and confirms it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    render(<CopyPostButton post={"My post\n\nSecond line"} />);
    await click();
    expect(writeText).toHaveBeenCalledWith("My post\n\nSecond line");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Post copied to the clipboard.");
  });

  it("goes back to Copy post after a moment", async () => {
    vi.useFakeTimers();
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    render(<CopyPostButton post="My post" />);
    await click();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole("button", { name: "Copy post" })).toBeInTheDocument();
  });

  it("goes back to Copy post when the post changes", async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    const { rerender } = render(<CopyPostButton post="My post" />);
    await click();
    rerender(<CopyPostButton post="My post, edited" />);
    expect(screen.getByRole("button", { name: "Copy post" })).toBeInTheDocument();
  });

  it("says so when the browser refuses", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    render(<CopyPostButton post="My post" />);
    await click();
    expect(screen.getByRole("button", { name: "Couldn’t copy" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("could not be copied");
  });
});
