# Spec compliance matrix — Project_Wordle.pdf (CSci 130, Fall 2026)

Requirement-by-requirement assessment against the professor's specification and
the 100-point grading rubric. **Evidence** cites the implementing file or the
test that confirmed behaviour.

Legend: **PASS** = implemented & verified · **PARTIAL** = works with a noted gap ·
**FAIL** = not met · **BLOCKED** = can't verify here · **N/A** = not applicable.

Verification method: automated tests (`node tests/engine.test.mjs`, PHP `-l`),
live guest + authenticated play in Chrome, and direct API calls. Items marked
*(code)* were confirmed by inspection/unit test but not re-exercised live.

---

## §18 Acceptance checklist

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | All required pages present, consistent nav, current page identifiable | PASS | `pages/` has home, rules, creator, play, login, register, leaderboard (+about, howToPlay); `layout.html` nav; `layout.js` `nav-active` |
| 2 | Browser fetches a server-hosted five-letter dataset | PASS | `words.php` → `gameApi.getWords()`; not embedded in JS |
| 3 | JS enforces five letters and ≤ six guesses | PASS | `engine.js` `addLetter`/`submit`/`MAX_ROWS`; tests |
| 4 | Repeated letters evaluated correctly | PASS | `evaluateGuess`; tests + live THESE/CABLE |
| 5 | Scoring 1024/512/256/128/64/32; loss 0 | PASS | `engine.js`+`lib/games.php`; live win=512, API win trial3=256 |
| 6 | Accounts persist in a DBMS; passwords hashed | PASS | `users` table; `register.php` `password_hash()` |
| 7 | Authed results update score/played/completed/won/total time | PASS | live login→play→stats 256/7/1; `stats.php` |
| 8 | Leaderboard sorts by score, games played, total time, completed | PASS | live sort toggle; `leaderboard.php` whitelist |
| 9 | Server prevents duplicate completion & unauthorized updates | PASS | API: duplicate→409, nonexistent→404, foreign→403 |
| 10 | Responsive, keyboard-usable, not colour-only | PASS | hamburger + media queries; glyphs + aria-labels + live region |
| 11 | README, schema/migrations, API docs, dataset citation, tests | PASS | README, `sql/*.sql`+`SCHEMA.md`, API table, `DATASETS.md`, tests |

---

## §3–§5 Architecture, pages, dataset

| Requirement | Status | Evidence |
|---|---|---|
| PHP server, no framework; Apache-compatible | PASS | plain PHP; works under `php -S` and Apache/XAMPP (`API_BASE` auto-detects subfolder) |
| Game logic client-side JS (no 3rd-party Wordle pkg) | PASS | `engine.js`/`view.js`/`game.js` |
| Passwords/DB creds never in client code | PASS | only in gitignored `config.php` |
| Required pages + consistent header/nav/footer | PASS | `layout.html` injected by `layout.js` |
| Current page visually identifiable | PASS | `.nav-active` highlight |
| Works on desktop & mobile widths | PASS *(CSS; live mobile resize sandbox-limited)* | media queries @640/@480; hamburger verified |
| Dataset via HTTP endpoint, async load, not embedded | PASS | `words.php` + `fetch` |
| Normalize case, de-dupe, reject non-5-letter | PASS | `words.php` + `gameApi.js` + build pipeline |
| Handle unavailable/malformed dataset gracefully | PASS | `words.php` JSON 500; `game.js` boot catch shows message |
| Supports target selection AND guess validation (separate lists preserved) | PASS | `answers.txt` (pool) + `guesses.txt` (dictionary); `answers ⊆ guesses` enforced |
| Unbiased target selection | PASS | uniform `Math.random` over answer pool; test "target only from answer pool" |

---

## §6 Game rules & client behaviour

| Requirement | Status | Evidence |
|---|---|---|
| Load+validate dataset, init 6×5 board | PASS | `game.js` boot; `play.html` |
| Physical + on-screen keyboard (letters/Backspace/Enter) | PASS | live typed + clicked |
| Submit only when 5 letters AND in allowed list | PASS | `submit()` guards; live CRANE accepted, ZZZZZ rejected |
| Evaluate, show feedback, update keyboard, advance | PASS | `revealGuess`/`#markKey` |
| End on correct guess or 6th wrong | PASS | live win + loss |
| Show target, result, points, time, new-game control | PASS | summary + Play again |
| Three letter states, count-based duplicates | PASS | `evaluateGuess`; tests |
| Scoring 1024/2^(n-1); cumulative = sum | PASS | `engine.js`/`games.php`; `stats.php` SUM |
| Timing from board-ready to end; seconds to server; server validates numeric/≥0/≤max | PASS | `timer.js`; `complete.php` range check (0..3600) |
| §6.1-5 optional "−32 for non-list guess" | N/A (not implemented) | spec says "you can"; we hard-block non-list guesses per §6.1-4 instead |

---

## §7–§10 Accounts, statistics, persistence, data model

| Requirement | Status | Evidence |
|---|---|---|
| Unique username + password registration | PASS | `register.php`; UNIQUE index |
| Modern password hashing; never plaintext | PASS | `password_hash()` (bcrypt) |
| Token auth; protected endpoints reject unauth | PASS | JWT; 401 on start/complete/stats w/o token |
| Clear success/error feedback; no over-disclosure | PASS | `authForm.js`; login uses generic error |
| All input validated server-side; parameterized SQL | PASS | `register.php`/`login.php` validation; prepared stmts |
| Stats: cumulative score, played, completed, won, total time | PASS | `stats.php`; live values correct |
| Abandoned games don't count as completed/time/score | PASS | `start.php` abandons; `stats.php` filters |
| Game page shows score, played, won, total time | PASS | `play.html` stats panel (live) |
| Data model: users + games minimum fields | PASS | `setup.sql`, `games_setup.sql`, `SCHEMA.md` |
| Prevent crediting a game more than once | PASS | atomic status-guarded UPDATE → 409 |

---

## §11–§12 API contract, validation & error handling

| Requirement | Status | Evidence |
|---|---|---|
| words / register / login / logout / me / start / complete / leaderboard | PASS | all present (routes named differently but equivalent) |
| `GET /me` returns user and cumulative statistics | PASS | `me.php` returns `{user, stats}` via shared `user_stats()`; verified live |
| Server recomputes score, validates ownership/state, rejects duplicate, never trusts client total | PASS | `complete.php`; API tests 409/404/403/400 |
| Reject guesses not 5 alpha / not in list | PASS | `submit()`; live |
| Prevent input while animations / async completion pending | PASS | `locked` flag in `game.js`; live 6-guess authed game kept all input |
| Prevent guesses after terminal state / >6 | PASS | `isOver` guard; test |
| Handle word-list/auth/stats/leaderboard failures gracefully | PASS | JSON errors; boot catch; global 500 handler |
| Reject invalid leaderboard sort/direction | PASS | `leaderboard.php` whitelist → 400 (live) |
| Prevent duplicate completion & cross-user modification | PASS | 409 + ownership 403/404 |
| Correct repeated-letter feedback (target & guess) | PASS | tests + live |

---

## §13 Accessibility & interface quality

| Requirement | Status | Evidence |
|---|---|---|
| Semantic landmarks, titles, visible focus, ordered headings | PASS | `<header>/<main>/<footer>`, page `<title>`, `:focus-visible` styles |
| Gameplay + leaderboard sorting without a mouse | PASS | physical keyboard play; header `<button>`s sortable |
| Letter state NOT by colour alone | PASS | per-tile glyphs (✔/◆/✕) + aria-labels + SR live announcer |
| Sufficient contrast, readable at mobile/desktop | PASS *(visual)* | dark theme, media-query sizing |
| ARIA live region for invalid/results/status | PASS | `#status` `role=status`, `#board-announcer` live region |
| Never show target before game ends / in ordinary content | PASS | target only in post-game summary; no instrumentation left |

---

## §14 Testing requirements

| Area | Status | Evidence |
|---|---|---|
| Scoring (trials 1–6, loss, cumulative) | PASS | engine tests; live/API 512/256/0 |
| Letter evaluation (all states, duplicates) | PASS | engine tests; live |
| Input (short/long/nonletters/not-in-list/both keyboards) | PASS | tests + live |
| Authentication (register/login/dup/wrong pw/logout/protected) | PASS | API + live; dup username 422, protected 401 |
| Persistence (survives refresh & re-login; no double completion) | PASS | live reload kept session+stats; 409 |
| Leaderboard (every sort both directions; numeric time; ties) | PASS *(score/time live; others code)* | live sort toggle + HH:MM:SS; tie-breakers in SQL |
| Resilience (server/dataset/malformed/DB error handled) | PASS | forced query failure → JSON 500 no leak; boot catch |

---

## §17 Grading rubric (100 pts) — self-assessment

| Category | Pts | Status | Notes |
|---|---|---|---|
| Client-side Wordle implementation | 25 | PASS | gameplay, validation, duplicates, keyboard, score, timer, end states all verified |
| Server & word dataset | 10 | PASS | validated two-list delivery; graceful errors |
| Authentication & security | 15 | PASS | hashing, JWT (pinned alg + `hash_equals`), protected routes, server validation, prepared stmts |
| Database & statistics | 15 | PASS | schema + `SCHEMA.md`; correct persistence; duplicate protection |
| Leaderboard | 10 | PASS | required columns, aggregates, both-direction sort, HH:MM:SS |
| Pages, design & accessibility | 10 | PASS | all pages, responsive nav, keyboard access, non-colour cues |
| Code quality | 5 | PASS | modular (engine/view/timer, lib/*), clear names, comments, dead code removed |
| Testing & error handling | 5 | PASS | engine tests + documented browser/API results; graceful failures |
| Documentation & demonstration | 4/5 PARTIAL | PARTIAL | all docs present (README, SCHEMA, API, DATASETS citation, SECURITY); the live lab **demonstration** is a scheduled in-person task the team must perform |

**Estimated: ~99/100**, pending only the in-person demonstration (§15/§17) which
cannot be performed from the repo.

---

## Known gaps / notes

- **Outcome trust:** per §11, the server trusts client `won`/`attempts` (ranges,
  ownership, state, and duplicate are validated). This is explicitly allowed.
- **Live mobile rendering** was assessed from CSS; the automation sandbox blocks
  resizing below 50% of screen. Media queries + hamburger toggle were verified.
- **In-person demonstration** (registration, gameplay, scoring, persistence,
  leaderboard sorting) must be done by the team during the last-week lab.
