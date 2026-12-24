/**
 * The writer's past posts: pasted in, or read from the Shares.csv in the copy
 * of their data LinkedIn gives them. Kept in local storage and nowhere else.
 */
import { getCharacterCount, isBlank } from "./post";

export const POSTS_KEY = "story-to-feed:past-posts:v1";
/** Newest posts say most about how someone writes now, and storage is small. */
export const MAX_POSTS = 200;
export const MAX_POST_CHARS = 6000;
/** Larger than any export of posts, small enough to read without freezing the page. */
export const MAX_CSV_BYTES = 10_000_000;

type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "setItem" | "removeItem">;

const tidy = (text: string) => text.replace(/\r\n?/g, "\n").trim();

/** Posts from one paste. A line holding only dashes, such as ---, parts one post from the next. */
export function splitPasted(text: string): string[] {
  return tidy(text)
    .split(/\n[ \t]*-{3,}[ \t]*(?=\n|$)/)
    .map(tidy)
    .filter((post) => !isBlank(post));
}

/** New posts in front of the old ones, without repeats, very long ones or more than fit. */
export function addPosts(current: string[], added: string[]): string[] {
  const all = [...added.map(tidy), ...current].filter(
    (post) => !isBlank(post) && getCharacterCount(post) <= MAX_POST_CHARS,
  );
  return [...new Set(all)].slice(0, MAX_POSTS);
}

/** Rows of a CSV file: quoted cells may hold commas, line breaks and doubled quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && source[i + 1] === "\n") i++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((value) => value.trim()));
}

/** Some exports quote every line of a post inside the cell. Only then are those quotes taken off. */
function unwrapLines(text: string): string {
  const lines = text.split("\n");
  const wrapped =
    lines.length > 1 &&
    lines.every(
      (line, i) =>
        (i === 0 || line.startsWith('"')) && (i === lines.length - 1 || line.endsWith('"')),
    );
  if (!wrapped) return text;
  return tidy(
    lines
      .map((line, i) =>
        line
          .slice(i === 0 ? 0 : 1)
          .replace(i === lines.length - 1 ? /$^/ : /"$/, "")
          .replaceAll('""', '"'),
      )
      .join("\n"),
  );
}

export type SharesResult = { ok: true; posts: string[] } | { ok: false; reason: string };

/** The posts in a Shares.csv, newest first. Reposts without words of the writer's own are left out. */
export function readShares(text: string): SharesResult {
  const [header, ...rows] = parseCsv(text);
  const column = (name: string) =>
    header?.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase()) ?? -1;
  const commentary = column("ShareCommentary");
  if (commentary < 0) {
    return {
      ok: false,
      reason: "That is not a LinkedIn Shares.csv: it has no ShareCommentary column.",
    };
  }
  const date = column("Date");
  const posts = rows
    .map((row, order) => ({
      text: unwrapLines(tidy(row[commentary] ?? "")),
      date: date < 0 ? "" : (row[date] ?? "").trim(),
      order,
    }))
    .filter((post) => !isBlank(post.text))
    .sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order)
    .map((post) => post.text);
  return posts.length
    ? { ok: true, posts }
    : { ok: false, reason: "No posts with text were found in that file." };
}

export function loadPosts(storage: ReadStorage | null): string[] {
  try {
    const value: unknown = JSON.parse(storage?.getItem(POSTS_KEY) ?? "[]");
    return Array.isArray(value)
      ? addPosts(
          [],
          value.filter((post): post is string => typeof post === "string"),
        )
      : [];
  } catch {
    return [];
  }
}

/** Save the posts. None at all removes the entry. Returns false if nothing could be stored. */
export function savePosts(storage: WriteStorage | null, posts: string[]): boolean {
  if (!storage) return false;
  try {
    if (posts.length) storage.setItem(POSTS_KEY, JSON.stringify(posts));
    else storage.removeItem(POSTS_KEY);
    return true;
  } catch {
    return false;
  }
}
