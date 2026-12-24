import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { VoicePanel } from "./voice-panel";
import { usePastPosts } from "@/hooks/use-past-posts";
import { POSTS_KEY } from "@/lib/past-posts";
import { DEFAULT_RULES, normalizeRules, type WritingRules } from "@/lib/rules";
import { compareVoice, learnVoice } from "@/lib/voice";
import { BAKER_DRAFT, BAKER_POSTS, GLOSSY_DRAFT } from "@/lib/voice.fixtures";

let latest: WritingRules = DEFAULT_RULES;

/** The panel with real state behind it, as the page wires it. */
function Harness({ draft = "" }: { draft?: string }) {
  const past = usePastPosts();
  const [rules, setRules] = useState(DEFAULT_RULES);
  latest = rules;
  const profile = learnVoice(past.posts);
  return (
    <VoicePanel
      posts={past.posts}
      saved={past.saved}
      profile={profile}
      checks={compareVoice(draft, profile)}
      rules={rules}
      onRulesChange={(update) => setRules((current) => normalizeRules(update(current)))}
      onAdd={past.add}
      onRemove={past.remove}
      onClear={past.clear}
    />
  );
}

const open = () => fireEvent.click(screen.getByRole("button", { name: /past posts$/i }));
const paste = (text: string) => {
  fireEvent.change(screen.getByLabelText("Posts you wrote"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
};

beforeEach(() => localStorage.clear());

describe("VoicePanel", () => {
  it("asks for posts, counts down, then learns", () => {
    render(<Harness />);
    expect(screen.getByText(/Add 3 or more posts you wrote/)).toBeInTheDocument();
    open();
    paste(BAKER_POSTS[0]!);
    expect(screen.getByText(/1 post added. Add 2 more/)).toBeInTheDocument();
    paste(BAKER_POSTS.slice(1).join("\n---\n"));
    expect(screen.getByText("4 posts added.")).toBeInTheDocument();
    expect(screen.getByText(/Learned from 5 posts/)).toBeInTheDocument();
    paste(BAKER_POSTS[2]!);
    expect(screen.getByText("Nothing new was added.")).toBeInTheDocument();
  });

  it("shows where a draft differs, and that a familiar one does not", () => {
    localStorage.setItem(POSTS_KEY, JSON.stringify(BAKER_POSTS));
    const view = render(<Harness draft={GLOSSY_DRAFT} />);
    expect(screen.getByText("6 of 6 unlike your past posts")).toBeInTheDocument();
    expect(screen.getByText(/The longest starts/)).toBeInTheDocument();
    view.rerender(<Harness draft={BAKER_DRAFT} />);
    expect(screen.getByText("Like your past posts")).toBeInTheDocument();
  });

  it("turns habits into rules and a worn phrase into one to avoid, and back", () => {
    localStorage.setItem(POSTS_KEY, JSON.stringify(BAKER_POSTS));
    render(<Harness />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Use as my writing rules" }));
    expect(latest).toMatchObject({ lengthMin: 150, lengthMax: 300, emoji: "none" });
    expect(screen.getByRole("button", { name: "In your writing rules" })).toBeDisabled();
    const avoid = screen.getByRole("button", { name: "Avoid here is what I learned" });
    fireEvent.click(avoid);
    expect(latest.avoid.map((p) => p.text)).toContain("here is what I learned");
    fireEvent.click(avoid);
    expect(latest.avoid).toHaveLength(DEFAULT_RULES.avoid.length);
  });

  it("reads LinkedIn's file and explains another one", async () => {
    render(<Harness />);
    open();
    const choose = (text: string) =>
      fireEvent.change(screen.getByLabelText("Shares.csv from LinkedIn"), {
        target: { files: [new File([text], "Shares.csv", { type: "text/csv" })] },
      });
    choose("Name\nSomeone");
    expect(await screen.findByText(/not a LinkedIn Shares.csv/)).toBeInTheDocument();
    choose(
      [
        "Date,ShareCommentary",
        ...BAKER_POSTS.map((p, i) => `2026-01-0${i + 1},"${p.replaceAll('"', '""')}"`),
      ].join("\n"),
    );
    expect(await screen.findByText("5 posts added.")).toBeInTheDocument();
  });

  it("removes one post, or all of them after asking", async () => {
    localStorage.setItem(POSTS_KEY, JSON.stringify(BAKER_POSTS));
    render(<Harness />);
    open();
    fireEvent.click(screen.getByRole("button", { name: /Remove post: I burned/ }));
    expect(
      within(screen.getByRole("list", { name: "Past posts" })).getAllByRole("listitem"),
    ).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Remove all" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove all" }));
    await waitFor(() => expect(localStorage.getItem(POSTS_KEY)).toBeNull());
  });
});
