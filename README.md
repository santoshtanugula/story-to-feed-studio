<div align="center">

# LinkedIn Post Studio

**Write LinkedIn posts from your own stories, in your own voice.**<br>
Check them against your own writing rules and see how they look in the feed, before you post.

<a href="https://story-to-feed-studio.lovable.app"><img alt="Try it live" src="https://img.shields.io/badge/Try_it_live-%E2%86%92-0b5a7a?style=for-the-badge"></a>
&nbsp;
<a href="https://github.com/santoshtanugula/story-to-feed-studio/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/santoshtanugula/story-to-feed-studio?style=for-the-badge&logo=github&label=Stars&color=e3a008"></a>
&nbsp;
<a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-555?style=for-the-badge"></a>
&nbsp;
<a href="https://github.com/santoshtanugula/story-to-feed-studio/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/santoshtanugula/story-to-feed-studio/actions/workflows/ci.yml/badge.svg"></a>

<br><br>

<img src="docs/demo.gif" alt="Demo: typing a made-up story, the feed preview cutting at see more, and the checks updating as you type" width="760">

<sub>Made-up story by a made-up author. Checks update as you type; the preview cuts where LinkedIn shows "see more".</sub>

**If this helps you, a ⭐ helps others find it.**

</div>

---

No sign-in. No AI writing your post for you. What you type stays in your browser.

## Why

Most post tools generate text. The result sounds like everyone else's. This one starts from the other end: you write the story, and the tool does the checking a careful editor would do.

- Did a phrase you never use slip in?
- Did you name someone you must not name?
- Does this draft still sound like the posts you wrote before?
- Does the part people see before "see more" give them a reason to tap?
- Is every "I" and "my" line something that really happened?

## Features

| Feature                | What it does                                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Editor**             | Your name and your post, with a live character count against LinkedIn's 3,000 limit. Text over the limit turns the counter red but is never cut off.        |
| **Feed preview**       | A LinkedIn-style card cut where "see more" appears: three lines, or about 210 characters on desktop and 140 on a phone. Switch between the two.             |
| **Checks**             | Nine checks run as you type and give one verdict: ready to post, worth a second look, or fix before posting.                                                |
| **Opening lines**      | Three prompts on just the visible part: a person, a concrete number, and a reason to read on.                                                               |
| **Your writing rules** | Set the length you aim for, allow or forbid hashtags and links, choose emoji use, and keep your own lists of phrases to avoid and names never to mention.   |
| **Your voice**         | Add three or more of your past posts. Each new draft is then compared with how you usually write, and your posts' own habits can become your writing rules. |
| **Rules as a file**    | Export your rules as a file and import them in another browser. An imported file is cleaned first, and you are asked before it replaces your rules.         |
| **Saved draft**        | Your draft and your rules stay in this browser across refreshes. "Clear draft" removes the draft.                                                           |
| **Copy post**          | One button copies the post exactly as written, ready to paste into LinkedIn.                                                                                |
| **Light and dark**     | Follows your device by default. A switch in the header picks light or dark and remembers it, with no flash of the wrong theme on load.                      |

Works on a phone as well as a desktop:

<img src="docs/phone.png" alt="The checks, writing rules and feed preview on a phone" width="300">

## Usage

1. Open the [live demo](https://story-to-feed-studio.lovable.app), or run it locally (see [Install](#install)).
2. Type your name and write your post.
3. Read the **Checks** and **Opening lines** panels. Green needs nothing, amber is worth a look, red should be fixed.
4. Open **Your writing rules** to make the checks yours: add the phrases you never want to use and the names you must never mention.
5. Press **Copy post** and paste it into LinkedIn.

![The writing rules card, open](docs/writing-rules.png)

## The checks

Every check is plain logic in `src/lib`. There is no AI and no network call, so the same post always gets the same result.

| Check                           | Result | Rule                                                                                                |
| ------------------------------- | ------ | --------------------------------------------------------------------------------------------------- |
| Fits LinkedIn's limit           | Fail   | More than 3,000 characters. LinkedIn will refuse it.                                                |
| Length you aimed for            | Warn   | Outside your own range (1,200 to 2,000 by default).                                                 |
| Easy to read on a phone         | Warn   | A paragraph runs past 300 characters with no blank line. It says which one.                         |
| No hashtags                     | Warn   | A hashtag is present and your rules do not allow them.                                              |
| No links in the post            | Warn   | A link is present and your rules do not allow them.                                                 |
| Emoji                           | Warn   | More emoji than your rule allows: none, a few (two), or any.                                        |
| None of your avoided phrases    | Warn   | A phrase from your list appears, matched as a whole phrase in any case.                             |
| No names you never mention      | Fail   | A name from your never-mention list appears.                                                        |
| Every "I" and "my" line is true | Warn   | Counts first-person lines and asks you to confirm each one happened. The tool cannot know; you can. |

Opening-line prompts only ever warn:

| Prompt                  | Passes when the visible part…                                                    |
| ----------------------- | -------------------------------------------------------------------------------- |
| A person in the opening | has "I", "we", "you" or a person such as a manager or a friend                   |
| A concrete number       | has a digit or a number word                                                     |
| A reason to read on     | ends on a question, an open line, or mid-thought rather than a finished sentence |

## Your voice

![A press-release draft beside a baker's own habits: six differences, each with the number behind it](docs/your-voice.png)

Paste past posts, or choose the `Shares.csv` from the copy of your data LinkedIn gives you. They stay in your browser.

Seven habits are measured in each past post: sentence length, paragraph length, the first line, how often you say "I" or "we", whether you write "don't" or "do not", long dashes and exclamation marks. A draft gets a remark only where it falls outside your own range, and the remark shows both numbers. With few posts your range is taken wider, because a few posts show less of it. It never changes the verdict: sounding different can be what you want.

It counts; it does not judge. Two people with the same habits look the same to it.

Characters are counted as Unicode code points, so an emoji is one character, the way a reader sees it.

## Install

You need [Bun](https://bun.sh).

```sh
git clone https://github.com/santoshtanugula/story-to-feed-studio.git
cd story-to-feed-studio
bun install
bun run dev
```

Then open the address the terminal prints.

## Tests

```sh
bun run test          # unit and component tests (Vitest + Testing Library)
bun run lint          # ESLint
bunx tsc --noEmit     # type-check
bun run build         # production build
```

All four run on every pull request through GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)).

The rules live in pure functions, so most tests need no browser: give a post and a set of rules, assert the checks that come back.

## Architecture

```
src/
  lib/                  pure logic, no React, fully unit-tested
    post.ts             character count, feed-preview cut, avatar initial
    rules.ts            the WritingRules type, defaults, add/remove helpers
    preflight.ts        the nine post checks
    opening.ts          the three opening-line prompts
    draft.ts            read and write the draft in local storage
    rules-storage.ts    read and write the rules in local storage
    rules-file.ts       export the rules as a file; clean and read one back
    files.ts            save text as a file; read a chosen file
    clipboard.ts        copy with a clear success or failure
    theme.ts            light or dark: the choice, where it is kept, the pre-paint script
  hooks/
    use-draft.ts        draft state, restored after first render
    use-rules.ts        rules state, restored after first render
    use-theme.ts        theme choice, following the device until one is picked
  components/
    post-editor.tsx     name, post, counter, clear and copy
    feed-preview.tsx    the LinkedIn-style card
    checks-panel.tsx    post checks with one verdict
    opening-panel.tsx   opening-line prompts
    rules-panel.tsx     the settings card
    check-list.tsx      the row list both panels share
    ui/                 shadcn/ui components (generated)
  routes/index.tsx      the single page that wires it together
```

Three rules keep it simple:

1. **Logic lives in `src/lib`.** Components render what the functions return and never decide a rule themselves.
2. **Storage fails quietly.** In a private window or with storage blocked, the app still works; it just does not remember.
3. **Server and browser start the same.** The page is server-rendered, so saved state is read after the first render to avoid a mismatch.

Built with React 19, TypeScript, TanStack Start, Tailwind CSS 4, shadcn/ui and Vitest.

## Deploy

The live demo is published from this repository through [Lovable](https://lovable.dev), which builds `main` and hosts it.

To host it yourself:

```sh
bun run build
bun run preview       # serve the production build locally
```

The build output is a standard Nitro server bundle. There is no database and there are no environment variables to set.

## Privacy

Your draft, your rules and your never-mention names are stored in your browser's local storage and nowhere else. The app never sends your text anywhere. The hosted demo reports runtime errors to its host for debugging; those reports carry the error, not what you typed. Clearing your browser data, or "Clear draft" and "Reset to defaults", removes them.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the details. Good first steps:

- Look at the [open issues](https://github.com/santoshtanugula/story-to-feed-studio/issues).
- A new check is a pure function in `src/lib` plus tests. See `opening.ts` for a short example.
- Run the four commands under [Tests](#tests) before opening a pull request.

## Licence

MIT. See [LICENSE](LICENSE).
