# LinkedIn Post Studio

A free, open-source single-page tool for professionals to write LinkedIn posts from their own stories, in their own voice, and preview them before posting.

## What it does

- Edit your name and post with a live character counter. The counter turns red above 3000 characters; your text is never cut off.
- Preview a LinkedIn-style feed item with a name-initial avatar and preserved line breaks.
- Preview the first three lines or 210 characters, then expand with “see more” and collapse with “see less”.
- Display a placeholder Checks panel with an empty results list. Its amber badge is a placeholder, not a completed assessment. Green and red presentation states are ready for future check logic.
- Work on desktop and phone without signing in.

This version is frontend only. There are no AI calls, automated post checks, database, sign-in, saving, or LinkedIn publishing. Drafts exist only while the page is open and are lost on refresh. Feed reactions and action labels are decorative, not interactive. The footer repository URL is a placeholder; replace it when the public repository is available.

## Development

Requires Bun and a current Node.js version.

```sh
bun install
bun run dev
bun run test --maxWorkers=2
```

## Code organisation

- `src/routes/index.tsx`: the single page and in-memory draft state.
- `src/components/post-editor.tsx`: name, story editor, and counter.
- `src/components/checks-panel.tsx`: placeholder summary and future check results.
- `src/components/feed-preview.tsx`: feed item and expansion interaction.
- `src/lib/post.ts`: pure character, avatar, and truncation helpers. Future check logic belongs in `src/lib`.
- `src/lib/post.test.ts`: unit tests for the deterministic post rules.
- `src/styles.css`: shared semantic design tokens.

Built with React, TypeScript, TanStack Start, Tailwind CSS, and shadcn/ui. No backend is connected.

## Licence

MIT — see [LICENSE](LICENSE).
