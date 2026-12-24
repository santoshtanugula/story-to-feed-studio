import { describe, expect, it } from "vitest";
import {
  addPosts,
  loadPosts,
  MAX_POST_CHARS,
  MAX_POSTS,
  parseCsv,
  POSTS_KEY,
  readShares,
  savePosts,
  splitPasted,
} from "./past-posts";

describe("splitPasted", () => {
  it("parts posts at a line of dashes and nowhere else", () => {
    expect(
      splitPasted("One\n\nstill one -- yes\r\n---\r\nTwo\n - - \n-----\n\n---\nThree\n---"),
    ).toEqual(["One\n\nstill one -- yes", "Two\n - -", "Three"]);
    expect(splitPasted("  \n ")).toEqual([]);
  });
});

describe("addPosts", () => {
  it("puts new posts first, without repeats or endless ones", () => {
    expect(addPosts(["a", "b"], ["c", " a ", "", "x".repeat(MAX_POST_CHARS + 1)])).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("keeps the newest when there are too many", () => {
    const many = Array.from({ length: MAX_POSTS + 5 }, (_, i) => `post ${i}`);
    const kept = addPosts(["old"], many);
    expect(kept).toHaveLength(MAX_POSTS);
    expect(kept[0]).toBe("post 0");
    expect(kept).not.toContain("old");
  });
});

describe("readShares", () => {
  const header = "Date,ShareLink,ShareCommentary,SharedUrl,MediaUrl,Visibility";

  it("reads commas, line breaks and quotes inside a cell", () => {
    expect(parseCsv('\uFEFFa,b\r\n"1, ""2""\n3",4\r\n\r\n')).toEqual([
      ["a", "b"],
      ['1, "2"\n3', "4"],
    ]);
  });

  it("gives posts newest first and leaves out reposts without words", () => {
    const file = [
      header,
      '2026-01-02 09:00:00,https://example.com/1,"Older, but good",,,MEMBER_NETWORK',
      "2026-03-04 09:00:00,https://example.com/2,,https://example.com/x,,MEMBER_NETWORK",
      '2026-05-06 09:00:00,https://example.com/3,"First line""\n""\n""She said """"yes"""" to me.",,,MEMBER_NETWORK',
    ].join("\n");
    expect(readShares(file)).toEqual({
      ok: true,
      posts: ['First line\n\nShe said "yes" to me.', "Older, but good"],
    });
  });

  it("leaves a post's own quotes alone", () => {
    const file = `${header}\n2026-01-02,x,"""Yes."" She left.\nI said ""no"".",,,`;
    expect(readShares(file)).toEqual({ ok: true, posts: ['"Yes." She left.\nI said "no".'] });
  });

  it("says what is wrong with another file", () => {
    expect(readShares("First Name,Last Name\nA,B")).toMatchObject({ ok: false });
    expect(readShares("")).toMatchObject({ ok: false });
    expect(readShares(`${header}\n2026-01-01,x,,,,`)).toEqual({
      ok: false,
      reason: "No posts with text were found in that file.",
    });
  });
});

describe("storage", () => {
  it("keeps posts, and removes the entry when there are none", () => {
    localStorage.clear();
    expect(savePosts(localStorage, ["one", "two"])).toBe(true);
    expect(loadPosts(localStorage)).toEqual(["one", "two"]);
    savePosts(localStorage, []);
    expect(localStorage.getItem(POSTS_KEY)).toBeNull();
  });

  it("fails quietly", () => {
    for (const raw of ["{", "{}", "null", '[1,"ok",null]']) {
      expect(loadPosts({ getItem: () => raw })).toEqual(raw.includes("ok") ? ["ok"] : []);
    }
    const full = {
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
    };
    expect(savePosts(full, ["a"])).toBe(false);
    expect(savePosts(null, ["a"])).toBe(false);
  });
});
