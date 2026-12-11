import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PostEditor } from "./post-editor";

function renderEditor(props: Partial<Parameters<typeof PostEditor>[0]> = {}) {
  const handlers = { onNameChange: vi.fn(), onPostChange: vi.fn(), onClear: vi.fn() };
  render(<PostEditor name="" post="" {...handlers} {...props} />);
  return handlers;
}

const overLimitMessage = "Your post is over LinkedIn’s limit of 3000 characters.";
const noop = { onNameChange: () => {}, onPostChange: () => {}, onClear: () => {} };

describe("PostEditor", () => {
  it("reports typing in the name and the post", () => {
    const { onNameChange, onPostChange } = renderEditor();
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Maya" } });
    fireEvent.change(screen.getByLabelText("What’s your story?"), { target: { value: "Hello" } });
    expect(onNameChange).toHaveBeenCalledWith("Maya");
    expect(onPostChange).toHaveBeenCalledWith("Hello");
  });

  it("shows the character count against the limit", () => {
    renderEditor({ post: "Hi 👋" });
    expect(screen.getByText("4 / 3000")).toBeInTheDocument();
  });

  it("says nothing about the limit while the post fits", () => {
    renderEditor({ post: "a".repeat(3000) });
    expect(screen.getByText("3000 / 3000")).toBeInTheDocument();
    expect(screen.queryByText(/over/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("What’s your story?")).not.toBeInvalid();
  });

  it("shows and announces how far over the limit the post is", () => {
    renderEditor({ post: "a".repeat(3050) });
    expect(screen.getByText("· 50 over")).toBeInTheDocument();
    expect(screen.getByText(overLimitMessage)).toBeInTheDocument();
    expect(screen.getByLabelText("What’s your story?")).toBeInvalid();
  });

  it("announces crossing the limit once, not on every keystroke", () => {
    const { rerender } = render(<PostEditor name="" post={"a".repeat(3001)} {...noop} />);
    const status = screen.getByText(overLimitMessage);
    rerender(<PostEditor name="" post={"a".repeat(3050)} {...noop} />);
    expect(status).toHaveTextContent(overLimitMessage);
    rerender(<PostEditor name="" post={"a".repeat(3000)} {...noop} />);
    expect(status).toBeEmptyDOMElement();
  });

  it("has nothing to clear while the draft is empty", () => {
    renderEditor();
    expect(screen.getByRole("button", { name: "Clear draft" })).toBeDisabled();
    expect(screen.queryByText("Draft saved in this browser")).not.toBeInTheDocument();
  });

  it("does not call a post of only spaces a saved draft", () => {
    renderEditor({ post: "  \n " });
    expect(screen.queryByText("Draft saved in this browser")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy post" })).toBeDisabled();
  });

  it("asks before clearing and clears on confirm", () => {
    const { onClear } = renderEditor({ name: "Maya", post: "A post" });
    expect(screen.getByText("Draft saved in this browser")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear draft" }));
    const dialog = screen.getByRole("alertdialog", { name: "Clear this draft?" });
    expect(onClear).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Clear draft" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("keeps the draft when the writer backs out", () => {
    const { onClear } = renderEditor({ post: "A post" });
    fireEvent.click(screen.getByRole("button", { name: "Clear draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep draft" }));
    expect(onClear).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
