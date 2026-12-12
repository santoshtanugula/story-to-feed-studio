/**
 * Checks on the opening: the part of a post a reader sees in the feed before
 * tapping "see more". Plain pattern matching, no AI. These are prompts for the
 * writer, so nothing here ever fails a post; the worst result is a warning.
 */
import { getPostPreview, type PreviewDevice } from "./post";
import type { Check } from "./preflight";

const PRONOUN =
  /(?<![\p{L}\p{N}])(i|i['’]m|i['’]ve|i['’]d|i['’]ll|me|my|we|our|you|your|he|she|they|his|her|him|their|them)(?![\p{L}\p{N}])/iu;
/** "us" but not the country written as "US". */
const US = /(?<![\p{L}\p{N}])[Uu]s(?![\p{L}\p{N}])/u;
const ROLE =
  /(?<![\p{L}\p{N}])(manager|boss|colleague|friend|father|mother|dad|mom|mum|wife|husband|daughter|son|brother|sister|client|customer|founder|teacher|mentor|team)(?![\p{L}\p{N}])/iu;

const NUMBER_WORD =
  /(?<![\p{L}\p{N}])(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|crore|million|billion|half|twice|double)(?![\p{L}\p{N}])/iu;

const OPEN_ENDING = /(\?|:|…|\.\.\.|—|–)["'”’)\]]*$/u;
const CLOSED_ENDING = /[.!]["'”’)\]]*$/u;

export function hasPerson(text: string): boolean {
  return PRONOUN.test(text) || US.test(text) || ROLE.test(text);
}

export function hasNumber(text: string): boolean {
  return /\p{Nd}/u.test(text) || NUMBER_WORD.test(text);
}

export type OpeningEnding = "whole-post" | "open" | "mid-thought" | "finished";

/** How the visible part ends, which decides whether there is a reason to read on. */
export function openingEnding(text: string, device: PreviewDevice = "desktop"): OpeningEnding {
  const preview = getPostPreview(text.trim(), device);
  if (!preview.truncated) return "whole-post";
  const visible = preview.text.trimEnd();
  if (OPEN_ENDING.test(visible)) return "open";
  return CLOSED_ENDING.test(visible) ? "finished" : "mid-thought";
}

const endingChecks: Record<OpeningEnding, Omit<Check, "id">> = {
  "whole-post": {
    label: "Nothing is hidden",
    status: "pass",
    detail: "The whole post shows in the feed, so there is no “see more”.",
  },
  open: {
    label: "A reason to read on",
    status: "pass",
    detail: "The opening ends on a question or an open line.",
  },
  "mid-thought": {
    label: "A reason to read on",
    status: "pass",
    detail: "The cut lands mid-thought, so the reader has to tap to finish it.",
  },
  finished: {
    label: "A reason to read on",
    status: "warn",
    detail:
      "The opening ends on a finished thought. Try ending the last visible line on a question or an unfinished one.",
  },
};

/** The prompts for the part of the post that shows on that kind of screen. */
export function openingChecks(text: string, device: PreviewDevice = "desktop"): Check[] {
  const post = text.trim();
  if (!post) return [];
  const visible = getPostPreview(post, device).text;
  const person = hasPerson(visible);
  const number = hasNumber(visible);
  return [
    {
      id: "opening-person",
      label: "A person in the opening",
      status: person ? "pass" : "warn",
      detail: person
        ? "The reader has someone to follow."
        : "No “I”, “we”, “you” or person found. Open on who this happened to, not on a topic.",
    },
    {
      id: "opening-number",
      label: "A concrete number",
      status: number ? "pass" : "warn",
      detail: number
        ? "A number makes the opening specific."
        : "No number found. A real figure, date or count makes the opening specific.",
    },
    { id: "opening-pull", ...endingChecks[openingEnding(post, device)] },
  ];
}
