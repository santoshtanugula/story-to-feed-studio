import { describe, expect, it } from "vitest";
import { addAvoidPhrase, DEFAULT_RULES, phrasePattern } from "./rules";
import {
  applySuggested,
  compareVoice,
  learnVoice,
  matchesSuggested,
  MIN_POSTS,
  sentences,
  words,
} from "./voice";
import { BAKER_DRAFT, BAKER_POSTS, GLOSSY_DRAFT } from "./voice.fixtures";

const profile = learnVoice(BAKER_POSTS);
const off = (draft: string, posts = BAKER_POSTS) =>
  compareVoice(draft, learnVoice(posts))
    .filter((c) => c.status === "warn")
    .map((c) => c.id.replace("voice-", ""));

describe("words and sentences", () => {
  it("keeps contractions, hyphens and other scripts whole", () => {
    expect(words("I don’t re-read 2 posts")).toEqual(["I", "don’t", "re-read", "2", "posts"]);
    expect(words("नमस्ते दोस्तों")).toHaveLength(2);
  });

  it("ends a sentence at a full stop, a line break or a danda", () => {
    expect(sentences("One. Two? “Three.” Four\nFive\n\n🙂\nSix")).toEqual([
      "One.",
      "Two?",
      "“Three.”",
      "Four",
      "Five",
      "Six",
    ]);
    expect(sentences("यह एक है। यह दो है।")).toHaveLength(2);
  });

  it("does not end one at a short form or a decimal", () => {
    expect(sentences("Dr. Rao paid 3.5 crowns, e.g. in coins. She left.")).toHaveLength(2);
  });
});

describe("learnVoice", () => {
  it("needs enough posts, and blank ones do not count", () => {
    expect(learnVoice(BAKER_POSTS.slice(0, MIN_POSTS - 1))).toBeNull();
    expect(learnVoice([...BAKER_POSTS.slice(0, MIN_POSTS - 1), "  \n"])).toBeNull();
    expect(learnVoice(BAKER_POSTS.slice(0, MIN_POSTS))).not.toBeNull();
  });

  it("finds phrases that come back, once each and not in pieces", () => {
    expect(profile?.phrases).toEqual([{ text: "here is what I learned", posts: 3 }]);
  });

  it("lists phrases the avoid list then finds in the same posts", () => {
    const posts = ["Oven", "Till", "Door"].map(
      (what) =>
        `${what} first. Here’s what worked, for now, on the day: we baked early - very early.`,
    );
    const found = learnVoice(posts)?.phrases ?? [];
    expect(found.map((p) => p.text)).toContain("here's what worked");
    for (const { text } of found) {
      const rule = addAvoidPhrase({ ...DEFAULT_RULES, avoid: [] }, text).avoid[0];
      if (!rule) throw new Error(text);
      for (const post of posts) expect(phrasePattern(rule).test(post), text).toBe(true);
    }
  });

  it("does not call plain grammar a phrase", () => {
    const posts = ["It was in the end.", "It was in the car.", "It was in the sky."];
    expect(learnVoice(posts)?.phrases).toEqual([]);
  });

  it("suggests rules from what the posts do", () => {
    expect(profile?.suggested).toEqual({
      lengthMin: 150,
      lengthMax: 300,
      hashtags: false,
      links: false,
      emoji: "none",
    });
    const loud = Array.from({ length: 4 }, (_, i) => `Day ${i} 🎉🎉🎉 #bread www.example.com`);
    expect(learnVoice(loud)?.suggested).toMatchObject({
      hashtags: true,
      links: true,
      emoji: "free",
    });
  });

  it("applies the suggestions and leaves phrases and names alone", () => {
    if (!profile) throw new Error("no profile");
    const mine = { ...DEFAULT_RULES, neverMention: ["Acme"] };
    expect(matchesSuggested(mine, profile)).toBe(false);
    const next = applySuggested(mine, profile);
    expect(next).toMatchObject({ lengthMin: 150, emoji: "none", neverMention: ["Acme"] });
    expect(next.avoid).toBe(mine.avoid);
    expect(matchesSuggested(next, profile)).toBe(true);
  });
});

describe("compareVoice", () => {
  it("says nothing without a profile or before the draft is long enough", () => {
    expect(compareVoice(GLOSSY_DRAFT, null)).toEqual([]);
    expect(compareVoice("I baked. It went well.", profile)).toEqual([]);
  });

  it("accepts a new post in the writer's own voice", () => {
    expect(off(BAKER_DRAFT)).toEqual([]);
  });

  it("accepts each past post when it is learned from the others", () => {
    for (const post of BAKER_POSTS) {
      expect(
        off(
          post,
          BAKER_POSTS.filter((p) => p !== post),
        ),
      ).toEqual([]);
    }
  });

  it("points out where a glossy draft leaves it", () => {
    expect(off(GLOSSY_DRAFT)).toEqual([
      "sentences",
      "paragraphs",
      "opening",
      "person",
      "dashes",
      "shouting",
    ]);
    const [first] = compareVoice(GLOSSY_DRAFT, profile);
    expect(first?.detail).toMatch(
      /^Yours run about \d words; these run \d+\. The longest starts “/,
    );
  });

  it("never minds fewer dashes or exclamation marks than usual", () => {
    const loud = BAKER_POSTS.map((p) => p.replaceAll(".", "! —"));
    expect(off(BAKER_DRAFT, loud)).not.toContain("dashes");
    expect(off(BAKER_DRAFT, loud)).not.toContain("shouting");
  });

  it("notices a writer who shortens words writing them out", () => {
    const relaxed = BAKER_POSTS.map((p) => `${p}\n\nThat's it. I'm off. You're next.`);
    const stiff = `${BAKER_DRAFT}\n\nThat is it. I am off. You are next.`
      .replace("I'd planned", "I had planned")
      .replaceAll("didn't", "did not")
      .replaceAll("don't", "do not")
      .replaceAll("we've", "we have")
      .replaceAll("We'll", "We will");
    expect(off(BAKER_DRAFT, relaxed)).toEqual([]);
    expect(off(stiff, relaxed)).toEqual(["contractions"]);
  });
});
