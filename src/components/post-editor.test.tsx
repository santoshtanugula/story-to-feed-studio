import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PostEditor } from "./post-editor";

function renderEditor(props: Partial<Parameters<typeof PostEditor>[0]> = {}) {
  const handlers = { onNameChange: vi.fn(), onPostChange: vi.fn(), onClear: vi.fn() };
  render(<PostEditor name="" post="" {...handlers} {...props} />);
  return handlers;
}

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
