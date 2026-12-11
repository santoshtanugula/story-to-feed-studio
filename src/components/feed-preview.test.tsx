import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedPreview } from "./feed-preview";

const longPost = "word ".repeat(80).trim();

describe("FeedPreview", () => {
  it("shows the placeholder and a default name before anything is written", () => {
    render(<FeedPreview name="" post="" />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
    expect(screen.getByText("Your name")).toBeInTheDocument();
  });

  it("shows the placeholder for a post of only spaces", () => {
    render(<FeedPreview name="Maya" post={"  \n  "} />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
  });

  it("shows a short post in full with no see more", () => {
    render(<FeedPreview name="Maya Chen" post="A short post." />);
    expect(screen.getByText("A short post.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /see more/ })).not.toBeInTheDocument();
  });

  it("expands and collapses a long post", () => {
    render(<FeedPreview name="Maya" post={longPost} />);
    const article = screen.getByRole("article");
    expect(article).not.toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    expect(article).toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: "see less" }));
    expect(article).not.toHaveTextContent(longPost);
  });

  it("starts collapsed again when the post is replaced", () => {
    const { rerender } = render(<FeedPreview name="Maya" post={longPost} />);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(<FeedPreview name="Maya" post="" />);
    rerender(<FeedPreview name="Maya" post={`New post. ${longPost}`} />);
    expect(screen.getByRole("button", { name: /see more/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("stays expanded while the writer keeps typing", () => {
    const { rerender } = render(<FeedPreview name="Maya" post={longPost} />);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(<FeedPreview name="Maya" post={`${longPost} and more`} />);
    expect(screen.getByRole("button", { name: "see less" })).toBeInTheDocument();
  });
});
