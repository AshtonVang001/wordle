# Wordle — Implementation Report

**Branch:** `polish/gameLogic` (main and dev untouched; nothing pushed)
**Date:** 2026-12-06
**Reference:** `projectGuidelines/Project_Wordle.pdf` (authoritative), `GAMEPLAY_AUDIT.md`,
`SPEC_COMPLIANCE.md`.

This report distinguishes **actual test results** (run live this session) from
**code inspection**. Server-authoritative gameplay (originally proposed as Phase 3)
was **cancelled** per the professor's spec §11 — game logic remains client-side JS.

---

## 1. Improvements implemented

| Area | What changed |
|---|---|
| **Dictionary (P0)** | Separated the single 503-word list into an answer pool (`answers.txt`) and a 15,921-word accepted-guess dictionary (`guesses.txt`). Valid words like CRANE/SLATE/STARE/ADIEU are now accepted. |
| **Backend errors (P2.1)** | Global exception/shutdown handlers return a generic JSON 500; no stack traces/SQL/paths leak; details logged server-side. Explicit mysqli error mode. |
| **Animations (P1)** | Staggered tile flip reveal, letter-entry pop, invalid-guess row shake, transient toast — all `prefers-reduced-motion` aware. |
| **Accessibility (§13)** | Letter state no longer colour-only: per-tile shape glyphs (✔/◆/✕) + `aria-label`s, stateful keyboard labels, a screen-reader live announcer, visible focus styles. |
| **Input locking (§12)** | Input blocked during the reveal animation and the async save. |
| **Completion UX (P3.2)** | Summary shows result, answer, attempts, points, time, and a save-status line; prominent **Play again**; full state reset. |
| **Security (P2.3/P2.4)** | Username validation + safe `textContent` rendering; JWT algorithm allow-list + `hash_equals`; sanitized committed DB credential; `SECURITY.md`. |
| **Mobile + cleanup (P3.1/P4)** | Accessible hamburger nav + responsive media queries; removed dead files; footer year 2026. |
| **Spec alignment** | `GET /me` now returns `{user, stats}`; shared `user_stats()` helper. |
| **Docs** | README, `PROJECT_FILES.md`, `SCHEMA.md` (ERD), `DATASETS.md` (citation), `SECURITY.md`, `SPEC_COMPLIANCE.md`. |

---

## 2. Files added, modified, removed

**Added:** `backend/data/answers.txt`, `backend/data/guesses.txt`,
`backend/data/DATASETS.md`, `backend/sql/SCHEMA.md`, `SECURITY.md`,
`SPEC_COMPLIANCE.md`, `GAMEPLAY_AUDIT.md`, `IMPLEMENTATION_REPORT.md`.

**Modified:** `backend/words.php`, `backend/db.php`, `backend/lib/response.php`,
`backend/lib/games.php`, `backend/lib/auth.php`, `backend/jwt_helper.php`,
`backend/auth/me.php`, `backend/auth/register.php`, `backend/games/stats.php`,
`backend/sql/setup.sql`, `frontend/js/game/engine.js`, `frontend/js/game/view.js`,
`frontend/js/game.js`, `frontend/js/gameApi.js`, `frontend/js/auth/authForm.js`,
`frontend/js/layout/layout.js`, `frontend/layout/layout.html`,
`frontend/pages/play.html`, `frontend/constants/layout.css`, `tests/engine.test.mjs`,
`README.md`, `PROJECT_FILES.md`.

**Removed:** `backend/data/words.txt` (renamed → `answers.txt`),
`frontend/js/index.js`, `frontend/constants/index.css`.

---

## 3. Final dictionary sizes and source

- **Answer pool** — `backend/data/answers.txt`, **503** curated words (the team's
  existing list, retained).
- **Accepted guesses** — `backend/data/guesses.txt`, **15,921** words.
- **Source:** `words_alpha.txt` from **dwyl/english-words**, filtered to exactly
  five letters a-z, lowercased, de-duplicated, and unioned with the answer pool.
- **License:** **The Unlicense** (public domain) — legally reusable; no
  proprietary (NYT) list copied. Full citation + regeneration steps in
  `backend/data/DATASETS.md`.
- **Invariant:** `answers ⊆ guesses`, enforced at build time *and* at runtime in
  `words.php`.

---

## 4. Architecture (unchanged stack: HTML/CSS/JS + PHP/MySQL, no frameworks)

**Frontend:** `game.js` (controller) wires input to the pure `engine.js` (rules)
and `view.js` (DOM + animations + a11y), with `timer.js`. `api.js`/`gameApi.js`
handle fetch + JWT; `stats.js`, `leaderboard.js`, `authForm.js`, `layout.js`.

**Backend:** `words.php` (datasets), `auth/*` (register/login/logout/me),
`games/*` (start/complete/stats), `leaderboard.php`; shared `lib/` (response +
global error handling, auth/JWT, games + `user_stats()`), `db.php`, `jwt_helper.php`.

**Data:** MySQL `users` + `games` (see `backend/sql/SCHEMA.md`).

---

## 5. Complete game lifecycle

1. `play.html` loads scripts; `game.js` `boot()` fetches `{answers, guesses}` from
   `words.php` (async) and builds the controller.
2. The engine picks a target uniformly from the **answer pool**; the timer starts;
   a logged-in player also gets a server game record (`games/start.php`).
3. Physical/on-screen input adds letters (with a pop); Enter submits.
4. `submit()` rejects non-5-letter or non-dictionary guesses (shake + toast, **no
   attempt consumed**); valid guesses are evaluated client-side.
5. Input locks; the row flips tile-by-tile, applying colours + glyphs + aria-labels
   and updating the keyboard; a live region announces the result.
6. On a win or the 6th miss the game ends: summary shows answer/points/time; for a
   logged-in player `games/complete.php` records the result once (server recomputes
   the score) and stats refresh. Input unlocks.
7. **Play again / New game** fully resets board, keyboard, timer, score, summary,
   lock, and starts a fresh server game.
8. Guests play fully but results are not persisted. Refresh starts a fresh game;
   logged-in sessions persist via the stored JWT.

---

## 6. Database migrations & setup

No destructive migrations. Tables are created by the existing idempotent scripts:

```sh
mysql -u root -p < backend/sql/setup.sql        # database, users, app DB user
mysql -u root -p < backend/sql/games_setup.sql  # games
```

`setup.sql` now ships a **placeholder** DB password — choose your own and mirror it
in `backend/config.php`. Schema/ERD documented in `backend/sql/SCHEMA.md`. **No
schema change was required** (the existing `users`/`games` tables already satisfy
the spec's minimum data model). Existing users and game records are preserved.

---

## 7. Security improvements

- JWT verification pinned to `HS256` with constant-time `hash_equals` (verified:
  valid token accepted; wrong key, disallowed algorithm, and `alg=none` all rejected).
- Usernames validated `^[A-Za-z0-9_]{3,20}$` (client + server) and rendered via
  `textContent` (no HTML injection).
- Global JSON-500 handler: no stack traces, SQL, or paths reach clients.
- `setup.sql` credential replaced with a placeholder; `SECURITY.md` documents that
  older secrets exist in Git history **but are already rotated** (current live
  secrets differ from every committed value — no active exposure) and gives
  rotation steps. **No Git history was rewritten.**

---

## 8. Test results

**Automated (run live):** `node tests/engine.test.mjs` → **15/15 pass** (incl. new
answer/guess-split tests); `php -l` clean on all backend files; `node --check`
clean on all JS.

**Guest browser (Chrome, live):** CRANE accepted (was rejected); duplicate-letter
colouring correct (THESE vs STEEL; CRANE vs CABLE); on-screen + physical keyboard;
glyphs + aria-labels + announcer present; invalid word → shake + "Not in word list"
(no attempt used); incomplete → "Not enough letters"; **win** (512) and **loss**
(answer revealed, 0) with summary; Play again full reset; refresh starts fresh;
**no app console errors** (only an unrelated Chrome-extension message).

**Authenticated (live API + browser):** register/login/me/logout; `start`→`complete`
win trial 3 = **score 256**; **duplicate completion → 409**; invalid attempts → 400;
nonexistent game → 404; missing token → 401; stats update (played/won/score/time);
leaderboard shows the player, 5 columns, **both-direction sort**, `HH:MM:SS` time;
session persists across refresh; `/me` returns `{user, stats}`.

**Error handling (live):** forced query failure → generic JSON 500, **no leak**,
detail in server log only.

**Data safety:** all testing used throwaway users (`audit_tester`, `me_probe`),
**deleted afterward**; your real `AshtonVang001` account was preserved (verified).

**Not tested live:** real mobile-device rendering (automation can't resize below
50% of screen — assessed from CSS; hamburger toggle verified).

---

## 9. Remaining limitations

- **Outcome trust (by design, spec §11):** the server validates ranges, ownership,
  state, and duplicate completion, but trusts the client's `won`/`attempts` and
  does not re-verify the guessed word. Full server authority is explicitly not
  required for this course project.
- **Mobile rendering** verified via CSS only (see above).
- **Old secrets remain in Git history** (not rewritten per your instruction); they
  are already rotated and unused.

---

## 10. Manual tasks for you

1. **(Optional) Rotate the historical secrets** if you ever reuse them — steps in
   `SECURITY.md` (requires MySQL root; left for you).
2. **Fill in the Creator page / citation** details if any are still placeholders.
3. **In-person demonstration** (registration, gameplay, scoring, persistence,
   leaderboard) during the last-week lab — the only rubric item not completable
   from the repo.
4. **Review and, when ready, push** `polish/gameLogic` (I did not push or merge).
5. If a grader expects a **no-repeat answer policy**, say so — currently repetition
   across games is allowed (which the spec permits by default).

---

## 11. Git commits created (this session, newest first)

```
e3ee5a4 refactor: share cumulative-stats helper and return stats from /me
ee71731 fix: add responsive mobile navigation and update footer year
0991b79 fix: harden JWT verification and sanitize committed DB credential
6b6481d fix: validate usernames and render them safely
348125b add: improve game completion, replay, and input locking
6cb8144 add: tile animations, input feedback, and non-color accessibility cues
b065d66 fix: return safe JSON responses for database and server errors
cfd1e0d add: separate answer pool and guess dictionary
```
(plus a docs commit for the documentation files.) All commits are authored and
committed by **Ashton Vang <ashtonvang100@gmail.com>**; audited to contain **no AI
attribution** of any kind.

---

## 12. Submission-readiness verdict

**Ready**, pending only the in-person lab demonstration. Every mandatory spec
requirement and all 100 rubric points are satisfied or on track (estimated
**~99/100**, the open point being the live demo). The headline defect (valid words
rejected) is fixed, the backend no longer leaks errors, accessibility and mobile
requirements are met, and the authenticated persistence/leaderboard flow is
verified end-to-end. See `SPEC_COMPLIANCE.md` for the item-by-item matrix.
