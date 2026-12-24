/**
 * What a writer's past posts have in common, and where a draft leaves it.
 * Counting only, no AI: every remark can be checked against the posts by hand.
 */
import type { Check } from "./preflight";
import { getCharacterCount, isBlank } from "./post";
import { LINKEDIN_MAX_CHARS, type EmojiUse, type WritingRules } from "./rules";

/** Fewer posts than this say more about the posts than about the writer. */
export const MIN_POSTS = 3;
/** A shorter draft is not compared yet: a few words swing every average. */
export const MIN_DRAFT_WORDS = 40;

/** With this many posts or fewer, a habit's range is taken three times as wide as they show it. */
const FEW = 3;

const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu;
const SENTENCE_END = /(?<=[.!?…।]["'”’)\]]*)\s+/u;
/** A full stop after these does not end a sentence. */
const SHORT_FORM = /(?:^|[\s(])(?:e\.g|i\.e|mr|mrs|ms|dr|prof|vs|etc|approx|no|st|[A-Z])\.$/i;
const FIRST_PERSON = /^(?:i|me|my|mine|myself|we|us|our|ours)$|^(?:i|we)['’]/i;
const CONTRACTED =
  /\b\p{L}+(?:n['’]t|['’](?:m|re|ve|ll|d))\b|\b(?:it|that|there|what|here|let)['’]s\b/giu;
const WRITTEN_OUT =
  /\b(?:(?:do|does|did|is|are|was|were|has|have|had|could|would|should|will) not|cannot|i am|(?:you|we|they) are|(?:i|you|we|they) have|(?:i|you|we|they|it) will|it is|that is|there is)\b/gi;

export const words = (text: string): string[] => text.match(WORD) ?? [];

/** Sentences in order. A line break always ends one, as it does to a reader of a feed. */
export function sentences(text: string): string[] {
  const found: string[] = [];
  for (const line of text.split("\n")) {
    let held = "";
    for (const piece of line.trim().split(SENTENCE_END)) {
      held = held ? `${held} ${piece}` : piece;
      if (SHORT_FORM.test(held)) continue;
      if (words(held).length) found.push(held);
      held = "";
    }
    if (words(held).length) found.push(held);
  }
  return found;
}

const paragraphs = (text: string) =>
  text
    .trim()
    .split(/\n\s*\n/)
    .filter((p) => words(p).length);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / (numbers.length || 1);

/** The value a share `q` of the way through the numbers, between neighbours where it falls there. */
function quantile(numbers: number[], q: number): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const at = (sorted.length - 1) * q;
  const low = sorted[Math.floor(at)] ?? 0;
  return low + ((sorted[Math.ceil(at)] ?? low) - low) * (at - Math.floor(at));
}

type HabitId =
  "sentences" | "paragraphs" | "opening" | "person" | "contractions" | "dashes" | "shouting";

interface Habit {
  id: HabitId;
  label: string;
  /** The habit as one number, or null where the text gives nothing to go on. */
  measure: (text: string) => number | null;
  /** How far past the writer's own range a draft may go before it is worth a remark. */
  slack: number;
  /** Only more than usual is worth a remark: nobody misses an exclamation mark. */
  onlyMore?: boolean;
  usual: (value: number) => string;
  here: (value: number, text: string) => string;
}

const whole = (value: number) => String(Math.round(value));
const some = (value: number, one: string, many: string) =>
  `${whole(value)} ${Math.round(value) === 1 ? one : many}`;
const percent = (value: number) => `${whole(value * 100)}%`;
const perHundred = (hits: number, text: string) => (hits * 100) / (words(text).length || 1);

function shorten(text: string, limit = 60): string {
  const chars = Array.from(text);
  return chars.length <= limit
    ? text
    : `${chars
        .slice(0, limit)
        .join("")
        .replace(/\s+\S*$/u, "")}…`;
}

const longestSentence = (text: string) =>
  sentences(text).reduce((a, b) => (words(b).length > words(a).length ? b : a), "");

const HABITS: Habit[] = [
  {
    id: "sentences",
    label: "Sentence length",
    measure: (t) => mean(sentences(t).map((s) => words(s).length)),
    slack: 2,
    usual: (v) => `Yours run about ${some(v, "word", "words")}`,
    here: (v, t) => `these run ${whole(v)}. The longest starts “${shorten(longestSentence(t))}”`,
  },
  {
    id: "paragraphs",
    label: "Paragraph length",
    measure: (t) => mean(paragraphs(t).map((p) => words(p).length)),
    slack: 6,
    usual: (v) => `Yours run about ${some(v, "word", "words")}`,
    here: (v) => `these run ${whole(v)}`,
  },
  {
    id: "opening",
    label: "First line",
    measure: (t) => words(t.trim().split("\n")[0] ?? "").length,
    slack: 4,
    usual: (v) => `You open with about ${some(v, "word", "words")}`,
    here: (v) => `this one has ${whole(v)}`,
  },
  {
    id: "person",
    label: "I, my and we",
    measure: (t) => perHundred(words(t).filter((w) => FIRST_PERSON.test(w)).length, t),
    slack: 3,
    usual: (v) => `Usually ${whole(v)} in every 100 words`,
    here: (v) => `here ${whole(v)}`,
  },
  {
    id: "contractions",
    label: "Don’t or do not",
    measure: (t) => {
      const short = count(t, CONTRACTED);
      const chances = short + count(t, WRITTEN_OUT);
      return chances < 3 ? null : short / chances;
    },
    slack: 0.25,
    usual: (v) => `You shorten words like “don’t” ${percent(v)} of the time`,
    here: (v) => `here ${percent(v)}`,
  },
  {
    id: "dashes",
    label: "Long dashes",
    measure: (t) => perHundred(count(t, /—|\s–\s/g), t),
    slack: 0.5,
    onlyMore: true,
    usual: (v) => (v < 0.05 ? "You rarely use them" : `Usually ${v.toFixed(1)} in every 100 words`),
    here: (_, t) => `this draft has ${count(t, /—|\s–\s/g)}`,
  },
  {
    id: "shouting",
    label: "Exclamation marks",
    measure: (t) => perHundred(count(t, /!+/g), t),
    slack: 0.7,
    onlyMore: true,
    usual: (v) => (v < 0.05 ? "You rarely use them" : `Usually ${v.toFixed(1)} in every 100 words`),
    here: (_, t) => `this draft has ${count(t, /!+/g)}`,
  },
];

export interface HabitRange {
  id: HabitId;
  usual: number;
  low: number;
  high: number;
}

export interface VoiceProfile {
  posts: number;
  habits: HabitRange[];
  /** Phrases that come back in several posts, most used first. */
  phrases: { text: string; posts: number }[];
  /** The writer's own rules as their posts already follow them. */
  suggested: Pick<WritingRules, "lengthMin" | "lengthMax" | "hashtags" | "links" | "emoji">;
}

/** The writer's habits, or null until there are enough posts to call them habits. */
export function learnVoice(input: string[]): VoiceProfile | null {
  const posts = input.filter((post) => !isBlank(post));
  if (posts.length < MIN_POSTS) return null;
  const habits = HABITS.flatMap((habit) => {
    const values = posts.map(habit.measure).filter((v): v is number => v !== null);
    if (values.length < MIN_POSTS) return [];
    // The ends are trimmed a little, so one odd post among many does not stretch the range. A few
    // posts show less of a writer's range than there is, so the fewer there are, the wider it is taken.
    const low = quantile(values, 0.05);
    const high = quantile(values, 0.95);
    const room = (high - low) * Math.min(1, FEW / values.length);
    return [{ id: habit.id, usual: quantile(values, 0.5), low: low - room, high: high + room }];
  });
  return {
    posts: posts.length,
    habits,
    phrases: phrasesUsedAgain(posts),
    suggested: suggest(posts),
  };
}

const HASHTAG = /(^|\s)#[\p{L}_][\p{L}\p{M}\p{N}_]*/u;
const LINK = /\b(https?:\/\/|www\.)\S+/i;
const EMOJI = /\p{Extended_Pictographic}/gu;

function suggest(posts: string[]): VoiceProfile["suggested"] {
  const lengths = posts.map((post) => getCharacterCount(post.trim()));
  const clamp = (n: number) => Math.min(LINKEDIN_MAX_CHARS, Math.max(100, n));
  const often = (pattern: RegExp) =>
    posts.filter((p) => pattern.test(p)).length * 2 >= posts.length;
  const emoji = quantile(
    posts.map((p) => count(p, EMOJI)),
    0.8,
  );
  const use: EmojiUse = emoji < 0.5 ? "none" : emoji <= 2 ? "few" : "free";
  return {
    lengthMin: clamp(Math.floor(quantile(lengths, 0.1) / 50) * 50),
    lengthMax: clamp(Math.ceil(quantile(lengths, 0.9) / 50) * 50),
    hashtags: often(HASHTAG),
    links: often(LINK),
    emoji: use,
  };
}

/** Words that carry no meaning alone: a phrase made only of these is grammar, not a habit. */
const SMALL = new Set(
  "a an and are as at be been but by can could did do does for from had has have he her him his how i if in into is it its just me more my no not of on one or our out she so some than that the their them then there they this to too up us very was we were what when which who will with would you your about all also am any because before after over only other own same such these those through until while where why don't didn't it's i'm that's".split(
    " ",
  ),
);
const PHRASE_WORDS = [5, 4, 3];
const MAX_PHRASES = 6;

/** Phrases of three to five words found in at least three posts and one post in ten. */
function phrasesUsedAgain(posts: string[]): VoiceProfile["phrases"] {
  const needed = Math.max(3, Math.ceil(posts.length / 10));
  const seen = new Map<string, number>();
  for (const post of posts) {
    const mine = new Set<string>();
    // Only words with nothing but a space between them, so the avoid list finds the phrase as listed.
    for (const sentence of post.split(/[^\p{L}\p{M}\p{N}'’ -]+|\s-+\s| {2,}/u)) {
      const list = words(sentence.toLowerCase().replaceAll("’", "'"));
      for (const size of PHRASE_WORDS) {
        for (let i = 0; i + size <= list.length; i++) {
          const part = list.slice(i, i + size);
          if (part.some((word) => !SMALL.has(word))) mine.add(part.join(" "));
        }
      }
    }
    for (const phrase of mine) seen.set(phrase, (seen.get(phrase) ?? 0) + 1);
  }
  const found = [...seen]
    .filter(([, n]) => n >= needed)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || a[0].localeCompare(b[0]));
  const kept: { text: string; posts: number }[] = [];
  const around = (a: string, b: string) => ` ${a} `.includes(` ${b} `);
  // Longest first, so “i keep coming back to” is not also listed as “keep coming back”.
  for (const [text, n] of [...found].sort((a, b) => b[0].length - a[0].length)) {
    if (!kept.some((k) => around(k.text, text) && k.posts >= n)) kept.push({ text, posts: n });
  }
  return kept
    .filter((k, _, all) => !all.some((o) => o !== k && o.posts > k.posts && around(k.text, o.text)))
    .sort((a, b) => b.posts - a.posts || b.text.length - a.text.length)
    .slice(0, MAX_PHRASES)
    .map((k) => ({ ...k, text: k.text.replace(/^i\b/, "I").replace(/\bi(?=\s|'|$)/g, "I") }));
}

/** Each habit against the draft. Empty until the draft is long enough to compare. */
export function compareVoice(draft: string, profile: VoiceProfile | null): Check[] {
  if (!profile || words(draft).length < MIN_DRAFT_WORDS) return [];
  return profile.habits.flatMap((range) => {
    const habit = HABITS.find((h) => h.id === range.id);
    const value = habit?.measure(draft) ?? null;
    if (!habit || value === null) return [];
    const over = value > range.high + habit.slack;
    const under = !habit.onlyMore && value < range.low - habit.slack;
    return [
      {
        id: `voice-${habit.id}`,
        label: habit.label,
        status: over || under ? ("warn" as const) : ("pass" as const),
        detail:
          over || under
            ? `${habit.usual(range.usual)}; ${habit.here(value, draft)}.`
            : `${habit.usual(range.usual)}.`,
      },
    ];
  });
}

/** The writer's rules with length, hashtags, links and emoji set as their posts already do it. */
export function applySuggested(rules: WritingRules, profile: VoiceProfile): WritingRules {
  return { ...rules, ...profile.suggested };
}

export function matchesSuggested(rules: WritingRules, profile: VoiceProfile): boolean {
  const { suggested } = profile;
  return (Object.keys(suggested) as (keyof typeof suggested)[]).every(
    (key) => rules[key] === suggested[key],
  );
}
