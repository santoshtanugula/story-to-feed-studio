# LinkedIn Post Studio

## Session contract
- Outcome: a professional can write their story and inspect a LinkedIn-style preview on desktop or phone.
- Slice: one frontend page; no sign-in, persistence, AI, automated checks, or posting integration.
- Acceptance: name updates the avatar; line breaks survive preview; posts over 210 characters or three lines expand; 3000 is allowed and 3001 is red; empty inputs remain usable.
- Identity: LinkedIn-like blue, off-white, own-story language, MIT licence.
- Proof: helper unit tests, existing routing test, live desktop/mobile interaction, preview build diagnostics. Rollback: restore intentionally edited files from the preceding commit.

## Tasks
- [x] Build editor, placeholder checks, and feed preview.
- [x] Add pure helpers and rule tests.
- [x] Write README and MIT licence.
- [x] Verify live desktop/mobile flow and save changes.

## Verification
- Passed: six unit/routing tests; live input read-back; newline preservation; keyboard expand and collapse; 3000/3001 boundary; empty checks; 390px mobile layout and expansion; refresh clears the in-memory draft.
- Passed: rendered desktop/mobile screenshot inspection; no browser runtime errors; preview build diagnostics report build OK.
- Not applicable: server persistence, access control, AI evaluation; deliberately absent in this frontend slice.
- Not deployed: no publication requested. GitHub URL remains a documented placeholder.
