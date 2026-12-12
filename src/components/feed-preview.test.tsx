import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FeedPreview } from "./feed-preview";
import { OpeningPanel } from "./opening-panel";
import { openingChecks } from "@/lib/opening";
import type { PreviewDevice } from "@/lib/post";
import { DEFAULT_RULES, normalizeRules } from "@/lib/rules";

const longPost = "word ".repeat(80).trim();
const desktop = { device: "desktop" as const, onDeviceChange: () => {} };

describe("FeedPreview", () => {
  it("shows the placeholder and a default name before anything is written", () => {
    render(<FeedPreview {...desktop} rules={DEFAULT_RULES} name="" post="" />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
    expect(screen.getByText("Your name")).toBeInTheDocument();
  });

  it("shows the placeholder for a post of only spaces", () => {
    render(<FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={"  \n  "} />);
    expect(screen.getByText("Your story starts here.")).toBeInTheDocument();
  });

  it("shows a short post in full with no see more", () => {
    render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya Chen" post="A short post." />,
    );
    expect(screen.getByText("A short post.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /see more/ })).not.toBeInTheDocument();
  });

  it("expands and collapses a long post", () => {
    render(<FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={longPost} />);
    const article = screen.getByRole("article");
    expect(article).not.toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    expect(article).toHaveTextContent(longPost);
    fireEvent.click(screen.getByRole("button", { name: "see less" }));
    expect(article).not.toHaveTextContent(longPost);
  });

  it("starts collapsed again when the post is replaced", () => {
    const { rerender } = render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={longPost} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(<FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post="" />);
    rerender(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={`New post. ${longPost}`} />,
    );
    expect(screen.getByRole("button", { name: /see more/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("stays expanded while the writer keeps typing", () => {
    const { rerender } = render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={longPost} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    rerender(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={`${longPost} and more`} />,
    );
    expect(screen.getByRole("button", { name: "see less" })).toBeInTheDocument();
  });

  it("marks an avoided phrase where it appears", () => {
    render(
      <FeedPreview
        {...desktop}
        rules={DEFAULT_RULES}
        name="Maya"
        post="We leverage data every day."
      />,
    );
    const mark = screen.getByTitle("“leverage” is a phrase you avoid");
    expect(mark.tagName).toBe("MARK");
    expect(mark).toHaveTextContent("leverage (a phrase you avoid)");
  });

  it("marks a name the writer never mentions", () => {
    const rules = normalizeRules({ neverMention: ["Acme"] });
    render(<FeedPreview {...desktop} rules={rules} name="Maya" post="My first week at Acme." />);
    expect(screen.getByTitle("“Acme” is a name you never mention")).toHaveTextContent("Acme");
  });

  it("marks nothing in a clean post", () => {
    const { container } = render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post="A quiet Tuesday." />,
    );
    expect(container.querySelector("mark")).toBeNull();
  });

  it("marks phrases hidden behind see more once expanded", () => {
    const post = `${"word ".repeat(80)}and a testament to the team.`;
    const { container } = render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={post} />,
    );
    expect(container.querySelector("mark")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /see more/ }));
    expect(container.querySelector("mark")).toHaveTextContent("testament");
  });
});

describe("FeedPreview on desktop and phone", () => {
  // 179 characters: desktop shows it all, a phone cuts it.
  const midPost = "word ".repeat(36).trim();

  it("offers both screens with the chosen one marked", () => {
    render(<FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post="" />);
    const group = screen.getByRole("radiogroup", { name: "Preview as" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Desktop" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Phone" })).not.toBeChecked();
    expect(screen.getByText(/desktop shows “see more”, at about 210 characters/)).toBeVisible();
  });

  it("asks for the phone preview when Phone is chosen", () => {
    const onDeviceChange = vi.fn();
    render(
      <FeedPreview
        device="desktop"
        onDeviceChange={onDeviceChange}
        rules={DEFAULT_RULES}
        name="Maya"
        post=""
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Phone" }));
    expect(onDeviceChange).toHaveBeenCalledExactlyOnceWith("phone");
  });

  it("keeps a screen chosen when the chosen one is pressed again", () => {
    const onDeviceChange = vi.fn();
    render(
      <FeedPreview
        device="desktop"
        onDeviceChange={onDeviceChange}
        rules={DEFAULT_RULES}
        name="Maya"
        post=""
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Desktop" }));
    expect(onDeviceChange).not.toHaveBeenCalled();
  });

  it("cuts sooner on a phone", () => {
    const { rerender } = render(
      <FeedPreview {...desktop} rules={DEFAULT_RULES} name="Maya" post={midPost} />,
    );
    expect(screen.queryByRole("button", { name: /see more/ })).not.toBeInTheDocument();
    rerender(
      <FeedPreview
        device="phone"
        onDeviceChange={() => {}}
        rules={DEFAULT_RULES}
        name="Maya"
        post={midPost}
      />,
    );
    expect(screen.getByRole("button", { name: /see more/ })).toBeInTheDocument();
    expect(screen.getByRole("article")).not.toHaveTextContent(midPost);
    expect(screen.getByText(/a phone shows “see more”, at about 140 characters/)).toBeVisible();
  });

  it("runs the opening prompts on the screen that is chosen", () => {
    // The number is past what a phone shows but inside what desktop shows.
    const post = `${"I kept quiet about the plan for a long while and said nothing to the team. ".repeat(2)}Then 9 of us left in one week, and the rest is a longer story than fits here.`;
    function Page() {
      const [device, setDevice] = useState<PreviewDevice>("desktop");
      return (
        <>
          <FeedPreview
            device={device}
            onDeviceChange={setDevice}
            rules={DEFAULT_RULES}
            name="Maya"
            post={post}
          />
          <OpeningPanel checks={openingChecks(post, device)} device={device} />
        </>
      );
    }
    render(<Page />);
    expect(screen.getByRole("status")).toHaveTextContent("3 of 3 in place on desktop");
    fireEvent.click(screen.getByRole("radio", { name: "Phone" }));
    expect(screen.getByRole("status")).toHaveTextContent("2 of 3 in place on a phone");
    expect(screen.getByText(/No number found/)).toBeInTheDocument();
  });
});
