import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedPreview } from "./feed-preview";
import { DEFAULT_RULES, normalizeRules } from "@/lib/rules";

const longPost = "word ".repeat(80).trim();

describe("FeedPreview", () => {
  it("shows the placeholder and a default name before anything is written", () => {
    render(<FeedPreview rules={DEFAULT_RULES} name="" post="" />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
    expect(screen.getByText("Your name")).toBeInTheDocument();
  });

  it("shows the placeholder for a post of only spaces", () => {
    render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={"  \n  "} />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
  });

  it("shows a short post in full with no see more", () => {
    render(<FeedPreview rules={DEFAULT_RULES} name="Maya Chen" post="A short post." />);
    expect(screen.getByText("A short post.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /see more/ })).not.toBeInTheDocument();
  });

  it("expands and collapses a long post", () => {
    render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={longPost} />);
    const article = screen.getByRole("article");
    expect(article).not.toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    expect(article).toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: "see less" }));
    expect(article).not.toHaveTextContent(longPost);
  });

  it("starts collapsed again when the post is replaced", () => {
    const { rerender } = render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={longPost} />);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(<FeedPreview rules={DEFAULT_RULES} name="Maya" post="" />);
    rerender(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={`New post. ${longPost}`} />);
    expect(screen.getByRole("button", { name: /see more/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("stays expanded while the writer keeps typing", () => {
    const { rerender } = render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={longPost} />);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={`${longPost} and more`} />);
    expect(screen.getByRole("button", { name: "see less" })).toBeInTheDocument();
  });

  it("marks an avoided phrase where it appears", () => {
    render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post="We leverage data every day." />);
    const mark = screen.getByTitle("“leverage” is a phrase you avoid");
    expect(mark.tagName).toBe("MARK");
    expect(mark).toHaveTextContent("leverage (a phrase you avoid)");
  });

  it("marks a name the writer never mentions", () => {
    const rules = normalizeRules({ neverMention: ["Acme"] });
    render(<FeedPreview rules={rules} name="Maya" post="My first week at Acme." />);
    expect(screen.getByTitle("“Acme” is a name you never mention")).toHaveTextContent("Acme");
  });

  it("marks nothing in a clean post", () => {
    const { container } = render(
      <FeedPreview rules={DEFAULT_RULES} name="Maya" post="A quiet Tuesday." />,
    );
    expect(container.querySelector("mark")).toBeNull();
  });

  it("marks phrases hidden behind see more once expanded", () => {
    const post = `${"word ".repeat(80)}and a testament to the team.`;
    const { container } = render(<FeedPreview rules={DEFAULT_RULES} name="Maya" post={post} />);
    expect(container.querySelector("mark")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    expect(container.querySelector("mark")).toHaveTextContent("testament");
  });
});
