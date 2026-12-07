# Wordle — Comprehensive Gameplay Audit

**Project:** CSci 130 Wordle (HTML/CSS/JS + PHP/MySQL)
**Branch audited:** `polish/gameLogic`
**Date:** 2026-12-06
**Method:** Full source read + live guest playtesting in Chrome + backend endpoint probing via `curl`.
**Scope:** Audit, investigation, playtesting, and planning only. **No permanent application changes were made.**
A temporary one-line instrumentation hook was added to `game.js` to drive deterministic playtests, then reverted (`git checkout`); the tree is clean.

---

## Resolution status (post-implementation, 2026-12-06)

All approved roadmap items have been implemented, tested, and committed on
`polish/gameLogic`. See `SPEC_COMPLIANCE.md` for the full rubric matrix and
`IMPLEMENTATION_REPORT.md` for details.

| Issue (from this audit) | Priority | Status |
|---|---|---|
| Shared 503-word dictionary rejected valid words | P0.1 | ✅ FIXED — split into `answers.txt` (503) + `guesses.txt` (15,921); CRANE/SLATE/STARE/ADIEU/SMELL now accepted |
| Backend leaked fatal stack traces (HTTP 200) | P2.1 | ✅ FIXED — global JSON-500 handler; no leak; detail logged server-side |
| No tile flip / shake / toast animations | P1.1-1.3 | ✅ DONE — staggered flip, letter pop, row shake, transient toast (reduced-motion aware) |
| Letter state conveyed by colour only | §13 a11y | ✅ FIXED — per-tile glyphs + aria-labels + SR live announcer |
| No input lock during animation/async | §12 | ✅ FIXED — `locked` flag blocks input until reveal/save complete |
| Completion UX / replay | P3.2 | ✅ DONE — save-status line + prominent Play again; full reset |
| Committed DB credential in `setup.sql` | P2.3 | ✅ FIXED — placeholder; history documented in `SECURITY.md` (already rotated; no live exposure) |
| Self-XSS via username innerHTML | P2.4 | ✅ FIXED — `textContent` render + `^[A-Za-z0-9_]{3,20}$` validation (client + server) |
| JWT loose compare / alg from header | S6 | ✅ HARDENED — HS256 allow-list + `hash_equals` |
| Mobile navbar overflow | P3.1 | ✅ FIXED — accessible hamburger + responsive media queries |
| Footer year 2024; dead `index.js`/`index.css` | P4.1-4.2 | ✅ DONE — year 2026; dead files removed |
| Server-authoritative gameplay (P2.2) | — | ❌ CANCELLED — professor spec §11 explicitly does not require it; logic stays client-side |

---

## 1. Executive Summary

The application is a well-structured, cleanly separated multi-page Wordle clone. The **pure game engine is correct** — letter evaluation (including the hard duplicate-letter cases), scoring, win/loss, and input rejection all behave exactly as a Wordle engine should, and this was confirmed both by the existing unit tests and by live browser play.

However, the user's reported complaint is real and is the single most important defect:

> **P0 — The game rejects legitimate English words.** The engine uses **one 503-word list for *both* answer selection *and* guess validation.** Classic Wordle opening words — CRANE, SLATE, STARE, ADIEU — are rejected with *"Not in word list."* This makes the game feel broken even though every other mechanic works.

Beyond that, the audit found:

- A **real backend error-handling bug + information disclosure**: `leaderboard.php` (and the other raw-SQL paths) leak a **full PHP fatal-error stack trace with absolute file paths**, returned as **HTTP 200**, when a query fails. This directly contradicts the README's "graceful JSON 500" resilience claim.
- A **game-integrity gap** (already partly known): the answer is chosen **client-side** and the full word list is downloaded, so the client **knows the answer** and the server **trusts the client's `won`/`attempts`**. A logged-in user can trivially claim a perfect 1024 score every game.
- A **committed credential**: `backend/sql/setup.sql` hard-codes the application DB password in the repo (and its history). `config.php` itself was correctly never committed.
- A **self-XSS vector**: `layout.js` injects the username via `innerHTML`, and `register.php` places no character restriction on usernames.
- Missing **polish** typical of Wordle: no tile flip/reveal animation, no invalid-guess row shake, transient toast messages, or guess-distribution stats.

**Submission-readiness verdict:** **Not yet ready as a "plays like real Wordle" experience**, but very close. Fixing the single P0 dictionary issue is small and makes the game genuinely playable. The rest are quality/integrity improvements that can be prioritized.

---

## 2. Current Application Architecture

```
Browser (vanilla JS, ES modules + classic scripts)
  pages/*.html ── layout.js injects shared header/footer
  play.html ──▶ game.js (controller)
                 ├── game/engine.js  (pure rules: pick answer, evaluate, score)
                 ├── game/view.js     (all DOM: tiles, keyboard, status, summary)
                 └── game/timer.js    (count-up timer)
  api.js (window.WordleApi: JWT token in localStorage, fetch helper, auth)
  gameApi.js (words / start / complete / stats)   stats.js   leaderboard.js
        │  fetch JSON + Bearer token
        ▼
PHP JSON API (backend/)
  words.php          → data/words.txt  (validated 5-letter list)        [no auth]
  auth/*.php         → users table (password_hash + JWT)                [mixed]
  games/start.php    → INSERT game row, abandon old in_progress         [auth]
  games/complete.php → validate claim, server recomputes score          [auth, owner]
  games/stats.php    → aggregate the player's rows                      [auth]
  leaderboard.php    → one aggregated row per player                    [no auth]
  lib/ (response, auth, games)   db.php   jwt_helper.php   config.php
        ▼
MySQL (wordle): users, games
```

**Stack confirmed:** HTML, CSS, vanilla JS (ES modules + `fetch`), PHP 8 (tested on PHP 8.5), MySQL 8, hand-rolled JWT. No frameworks, no build step. This matches the course constraints.

---

## 3. Complete Gameplay Lifecycle (as actually implemented)

Each step below is traced to real code and marked **[frontend]** / **[backend]** and whether it **works**.

| # | Lifecycle step | How it works | File(s) | Side | Works? |
|---|---|---|---|---|---|
| 1 | Player opens the app | `play.html` loads scripts in order: `api.js`, `layout.js`, `gameApi.js`, `stats.js`, then `game.js` (module). `boot()` runs on `DOMContentLoaded`. | `play.html:191-199`, `game.js:125-139` | FE | ✅ |
| 2 | Game initializes | `boot()` fetches the word list, then `new GameController(words)` builds engine+view+timer and calls `newGame()`. | `game.js:125-131`, `game.js:13-31` | FE | ✅ |
| 3 | Word list loads | `GET /backend/words.php` reads `data/words.txt`, lowercases, dedupes (array keys), drops anything not `^[a-z]{5}$`, returns `{words:[…]}`. Client re-validates. | `words.php`, `gameApi.js:6-12` | BE+FE | ✅ |
| 4 | Secret answer selected | **Client-side**: `#pickTarget()` = `words[floor(Math.random()*len)].toUpperCase()`. | `engine.js:77-81` | FE | ✅ works, ⚠️ not secret |
| 5 | Answer stored | In the `WordleEngine` instance in browser memory (`this.target`). Not sent to / stored by the server. | `engine.js:71` | FE | ⚠️ client-readable |
| 6 | Physical keyboard | `document` `keydown` listener → `#handleKey`. Ignores Ctrl/Meta/Alt chords. | `game.js:58-61,73-88` | FE | ✅ |
| 7 | On-screen keyboard | Click delegation on `#keyboard`; `btn.dataset.key` → same `#handleKey`. | `game.js:63-66` | FE | ✅ |
| 8 | Add / remove letters | `engine.addLetter` (rejects non-letters & overflow), `engine.removeLetter`; view sets/clears the tile. | `engine.js:96-108`, `game.js:78-87` | FE | ✅ |
| 9 | Submit a guess | Enter → `engine.submit()` returns a plain result object; controller never computes rules. | `engine.js:112-142`, `game.js:90-103` | FE | ✅ |
| 10 | Validate guess | `submit()` rejects `over`, `incomplete` (<5), `unknown-word` (not in `#wordSet`). **`#wordSet` = the same 503 words.** | `engine.js:113-119` | FE | ⚠️ **P0** |
| 11 | Letter colors | `evaluateGuess`: first pass claims exact matches & decrements letter counts, second pass assigns `present` from remaining copies, else `absent`. | `engine.js:26-46` | FE | ✅ |
| 12 | Duplicate letters | Handled by the count-decrement algorithm. Live test THESE vs STEEL → `present,absent,correct,present,present`. | `engine.js:29-45` | FE | ✅ |
| 13 | Keyboard colors | `#markKey` upgrades a key only to a higher rank (`correct>present>absent>unused`). | `view.js:7-12,76-83` | FE | ✅ |
| 14 | Attempt tracking | `this.row` advances only on an **accepted** guess; rejected guesses don't consume a row. | `engine.js:127-132` | FE | ✅ |
| 15 | Timer | `Timer.start()` resets `startedAt`, ticks every 1 s; `elapsed()` = `floor((now-start)/1000)`. Reset per game. | `timer.js`, `game.js:29` | FE | ✅ |
| 16 | Win / loss | `submit()` sets `WON` on exact match, `LOST` on the 6th wrong guess. | `engine.js:125-129` | FE | ✅ |
| 17 | Score | `1024 >> row` on a win (1024/512/256/128/64/32), else 0. Computed FE for display **and** recomputed BE for saving. | `engine.js:140`, `games.php:9-15` | FE+BE | ✅ |
| 18 | Report to backend | On game end, logged-in players call `POST complete.php {game_id, won, attempts, duration_seconds}`. Guests skip it. | `game.js:44-55,120` | FE | ✅ |
| 19 | DB stores result | One atomic `UPDATE … WHERE status='in_progress'` sets status/attempts/score/duration/completed_at. Repeat → 0 rows → 409. | `complete.php:44-56` | BE | ✅ (logic) |
| 20 | Statistics | `stats.php` aggregates the player's rows (score sum, games played, completed, won, seconds). | `stats.php:15-31` | BE | ✅ (logic) |
| 21 | Leaderboard | `leaderboard.php` LEFT JOINs users↔games, aggregates per player, whitelisted sort + tie-breakers; client re-sorts. | `leaderboard.php`, `leaderboard.js` | BE+FE | ⚠️ error path leaks (see §10) |
| 22 | Start another game | "New game" button → `newGame()` fully resets engine, view, timer, and starts a new server game. | `game.js:25-31,68-70` | FE | ✅ |
| 23 | Refresh / leave | Guest: no persistence — reload = brand-new random game. Logged-in: `start.php` abandons the prior `in_progress` game and makes a new one. | `game.js:34-41`, `start.php:16-21` | FE+BE | ✅ (by design) |

---

## 4. Frontend vs Backend Responsibility Breakdown

| Concern | Frontend | Backend |
|---|---|---|
| Word list storage | — | `data/words.txt` (source of truth) |
| Word list delivery/validation | re-validates shape | `words.php` lowercases/dedupes/filters |
| Answer selection | **yes (`Math.random`)** | — |
| Guess evaluation / colors | **yes (`engine.js`)** | — |
| Guess-dictionary validation | **yes (`#wordSet`)** | — |
| Scoring | display only | **authoritative (`score_for`)** |
| Win/loss outcome | **decided here** | trusts the client's claim |
| Timer | **yes** | validates range only |
| Accounts / JWT | token storage + forms | hash, sign, verify |
| Game records / stats / leaderboard | render | **authoritative aggregation** |

**Takeaway:** scoring is server-authoritative, but *outcome* and *answer* are entirely client-side. That is the integrity gap in §10/§11.

---

## 5. Word List Investigation Results

**Exact findings (measured, not estimated):**

- **Count:** exactly **503** lines; **503** unique after lowercasing/trimming; **0** duplicates.
- **Malformed entries:** **none** — every line matches `^[a-z]{5}$`. No stray whitespace, no CRLF, no uppercase, no blank lines.
- **Parsing/encoding:** **not** the cause. `words.php` and `gameApi.js` both normalize correctly; the served list is identical (503 words).
- **Same list for both roles?** **Yes.** `engine.js:62-63` builds `#wordSet` (guess validation) from the **same** array used by `#pickTarget()` (answer selection). **This is the root cause of the P0 bug.**
- **FE/BE validation consistency:** consistent — both require exactly 5 letters a-z; both use the same source.

**Why valid words are rejected:** they're valid English, but not among the 503 curated answers, so `#wordSet.has()` returns false → `unknown-word`.

### Test-word results (20 common words)

| Word | In 503-list? | Accepted as a guess? |
|---|---|---|
| APPLE | yes | ✅ |
| AUDIO | yes | ✅ |
| RAISE | yes | ✅ |
| HOUSE | yes | ✅ |
| TRAIN | yes | ✅ |
| WORLD | yes | ✅ |
| ABOUT, OTHER, WATER, LIGHT, HEART, EARTH, PLANT, BREAD, SMILE, CHAIR | yes | ✅ |
| **CRANE** | **no** | ❌ rejected |
| **SLATE** | **no** | ❌ rejected |
| **STARE** | **no** | ❌ rejected |
| **ADIEU** | **no** | ❌ rejected |

14/20 accepted, **4 rejected — and the 4 rejected are among the most common real Wordle opening words.** Live-confirmed in the browser: typing CRANE → *"Not in word list."*, row not consumed.

### Other input behaviors (live-tested)

| Input | Result | Correct? |
|---|---|---|
| Invented word (ZZZZZ) | rejected `unknown-word` | ✅ (desired) |
| Incomplete (AB + Enter) | *"Not enough letters"*, attempt **not** consumed | ✅ |
| Non-list common word (SMELL) | rejected | ❌ feels wrong (same P0) |
| Duplicate letters (THESE) | colored correctly | ✅ |
| Lowercase typing | uppercased automatically | ✅ |

> **Note:** "Invalid guesses must not consume an attempt" is **already satisfied** — `submit()` returns early before advancing `row`.

### Proposed dictionary architecture (recommendation, not yet implemented)

Separate the two roles:

1. **Answer pool** — keep the curated **503** words (`data/words.txt`). These are recognizable; good answers.
2. **Accepted-guess dictionary** — a large list (~10k+) of legitimate 5-letter English words.

**Invariant:** `answers ⊆ guesses` (every answer must be an accepted guess). Enforce by unioning the answer pool into the guess set.

**Dataset candidates (local, legally reusable):**

| Source | Size (5-letter) | License | Notes |
|---|---|---|---|
| **dwyl/english-words** (`words_alpha.txt`, filtered) | ~15,900 | **Unlicense (public domain)** | Clean, well-known, download once and commit the filtered 5-letter subset. **Recommended.** |
| `/usr/share/dict/words` (already on this Mac) | **10,239** | BSD / public-domain (Webster's 2nd, 1934) | Zero download; includes some archaic/proper words, acceptable for a *guess* list. Good fallback. |
| Original Wordle guess list (~12,972) | 12,972 | ⚠️ NYT-derived | **Avoid** unless reuse is verified — the task says not to copy proprietary Wordle data. |

**Recommended integration (minimal, keeps the architecture):**
- Add `backend/data/guesses.txt` (the large list) alongside `answers.txt` (rename or keep `words.txt` as the answer pool).
- `words.php` returns `{ answers: [...], guesses: [...] }` (or add `guesses.php`). The server validates/filters both and unions answers into guesses.
- `WordleEngine` takes `{ answers, guesses }`: `#pickTarget()` from `answers`, `#wordSet` from `guesses ∪ answers`.
- Document the dataset source + license in `README.md` (the README already has a `*(Dataset source: fill in citation.)*` placeholder at line 58).

Complexity: **small.** One new file, ~15 lines of PHP, ~5 lines of engine change, a 2-line boot change.

---

## 6. Comparison Against Standard Wordle

| Mechanic | Standard Wordle | This project | Verdict |
|---|---|---|---|
| 5-letter guesses | yes | yes | ✅ match |
| 6 attempts | yes | yes (`MAX_ROWS=6`) | ✅ match |
| Valid-word checking | large guess dict | **503-word shared list** | ❌ **differs (bug)** |
| Correct (green) | yes | yes | ✅ |
| Present (yellow) | yes | yes | ✅ |
| Absent (gray) | yes | yes | ✅ |
| Duplicate-letter eval | count-based | count-based | ✅ match |
| Keyboard precedence | green>yellow>gray | green>yellow>gray>unused | ✅ match |
| Invalid-guess feedback | shake + toast | **plain status text, no shake/toast** | ⚠️ weaker |
| Invalid guess keeps attempt | no | no | ✅ match |
| Game-over lockout | yes | yes (`isOver` guard) | ✅ match |
| Answer reveal after loss | yes | yes (summary) | ✅ match |
| Tile flip animation | yes | **none (instant)** | ⚠️ polish gap |
| New game / reset | daily | **unlimited, full reset** | ✅ *(intentional project feature)* |

**Intentional project-specific features (keep — not bugs):** count-up **timer**, **scoring** (1024→32 decay), **leaderboard**, **accounts/stats**, and **unlimited replays**. These are legitimate course additions and should be preserved.

**Actual gaps vs standard Wordle:** (1) the guess dictionary (P0), (2) no flip animation, (3) no shake/toast on invalid input.

---

## 7. Actual Browser Playtesting Results

Played live in Chrome against `php -S localhost:8000` (guest mode). Targets observed via temporary instrumentation (since reverted).

| Scenario | Observed | Result |
|---|---|---|
| App loads, board/keyboard render | clean render, no app console errors | ✅ PASS |
| Common word not in list (CRANE) | *"Not in word list"*, row stays 0, tiles keep letters | ✅ PASS (but ❌ bad UX = P0) |
| Valid guess coloring (THESE vs STEEL) | `present,absent,correct,present,present` | ✅ PASS |
| Duplicate-letter eval | both E's handled correctly | ✅ PASS |
| Keyboard precedence | E=correct, T/S=present, H=absent | ✅ PASS |
| On-screen keyboard clicks | entered THESE by clicking keys | ✅ PASS |
| Incomplete guess (AB) | *"Not enough letters"*, no attempt used | ✅ PASS |
| **Win** (STEEL on guess 2) | all green, *"You got it!"*, **score 512**, summary shows word/points/time | ✅ PASS |
| **Loss** (6 wrong vs BEGIN) | *"Out of guesses"*, summary *"Better luck next time"*, **answer BEGIN revealed**, points 0 | ✅ PASS |
| New game reset | new random target, row 0, score 1024, timer→0, board+keyboard cleared, summary hidden | ✅ PASS |
| Multiple consecutive games | repeated cleanly | ✅ PASS |
| Refresh during game (guest) | fresh random game, no persistence | ✅ PASS (by design) |
| Console errors | none from the app (only a Chrome-extension iframe error, unrelated) | ✅ PASS |
| Backend auth gates (start/complete/stats w/o token) | 401 each | ✅ PASS |
| Method guard (POST words.php) | 405 | ✅ PASS |
| Leaderboard bad sort | 400 JSON | ✅ PASS |
| **Leaderboard happy path** | **raw PHP fatal stack trace w/ file paths, HTTP 200** | ❌ **FAIL (bug, §10)** |
| Authenticated playthrough, stats/leaderboard updates, auth persistence, duplicate-submit 409 (live) | **not run** — `games` table absent here and `wordle_app` lacks CREATE; creating it needs root MySQL (interactive password) | ⛔ **BLOCKED** |
| Mobile rendering (live) | window resize sandbox-restricted below 50% screen | ⚠️ NOT TESTED live (assessed from CSS, §9) |

---

## 8. Bugs and Functional Limitations

1. **[P0] Shared 503-word dictionary** rejects valid English guesses (CRANE/SLATE/STARE/ADIEU…). *Root cause: `engine.js:62-63`.*
2. **[P2] Backend leaks fatal errors.** Under PHP 8's default `mysqli` exception mode, a failed query throws an **uncaught** `mysqli_sql_exception`. `leaderboard.php:37-40`'s `if (!$result)` guard and `lib/games.php:20-30`'s `if(!$stmt)`/`if(!execute)` guards are effectively **dead code** — the exception escapes first, producing an HTML stack trace with **absolute paths + SQL**, returned as **HTTP 200**. The README's "stop MySQL → JSON 500, page stays usable" claim is **not** what actually happens.
3. **[P2] Client knows the answer & server trusts the outcome.** Answer is picked client-side (`engine.js:77`) and the full list is downloaded, so `window` state reveals the target; `complete.php` validates only *ranges* of `won`/`attempts`, not the actual word. A user can POST `{won:true, attempts:1}` for max score.
4. **[P2] Committed DB credential.** `sql/setup.sql:27` hard-codes the `wordle_app` password in the repo and its git history. (`config.php` was correctly never committed.)
5. **[P3] Self-XSS via username.** `layout.js:36` sets the navbar via `innerHTML` using `user.username`; `register.php` imposes no character whitelist (only non-empty). A username with HTML executes in that user's own navbar. (Leaderboard is safe — it uses `textContent`.)
6. **[P4] Footer year mismatch.** `layout.html:18` says "© 2024" while the project is Fall 2026.
7. **[P4] Empty/unused files.** `constants/index.css` is empty (0 bytes); `index.html` + `js/index.js` are a leftover "starter" home page duplicating `pages/home.html`.

---

## 9. Visual and Usability Assessment

Styling is clean, dark-themed, and faithful to Wordle's palette (greens/yellows/grays, CSS vars). The board uses `aspect-ratio:1` tiles in a responsive `min(100%,22rem)` grid; the keyboard is a flexible 3-row layout. Status uses `aria-live="polite"` (good), and the leaderboard uses `aria-sort` and `textContent` (good a11y + safety).

**Observed strengths:** consistent spacing, readable contrast, sensible summary panel that reveals the answer, score-if-you-win-now indicator, cumulative stats panel.

**Gaps / opportunities (preserve the existing visual identity):**

- **No tile flip/reveal animation** — reveals are instant. A sequential flip is the signature Wordle feel.
- **No invalid-guess feedback animation** — invalid words only change the status text; a subtle **row shake** + the yellow message reads much more clearly. (Also, the `#status` message uses the same yellow as "present" tiles.)
- **No transient toast** — messages persist in `#status` until the next action.
- **Summary is an inline panel, not a modal** — functional, but a clearer game-over result panel/modal with a prominent "Play again" would improve flow (the "New game" button sits above the summary).
- **No guess-distribution chart** — standard Wordle shows a histogram; the project has the data (attempts per game) to build one.
- **Mobile navbar risk (assessed from CSS, not live-tested):** `layout.html` has **8 nav links** in a single non-wrapping flex row at a fixed 56px header, with **no media query or hamburger menu**. On a ~390px phone these will crowd/overflow. The board/keyboard themselves should scale fine.
- **No letter-entry "pop"** — minor; a slight scale on keypress adds feedback.

---

## 10. Backend and Leaderboard Assessment

**How it works:**
- **Authenticated games created** by `start.php`: in a transaction, abandon any `in_progress` game for the user, then `INSERT` a new one; return `game_id`. Good — prevents multiple open games.
- **Outcomes recorded** by `complete.php`: ownership check, then one atomic `UPDATE … WHERE status='in_progress'`. A repeat changes 0 rows → **409** (clean idempotency / anti-double-submit).
- **Scores** recomputed server-side (`score_for`, `lib/games.php:9-15`). Client never submits a score. ✅
- **Timer & scoring:** the timer does **not** affect score (score depends only on win + attempt number). Duration is stored for stats/leaderboard time columns, range-validated (`0..MAX_GAME_SECONDS=3600`).
- **Leaderboard ranking/ties:** whitelisted sort column + direction; tie-breakers `completed DESC, total_seconds ASC, username ASC`. SQL injection-safe (whitelist, not interpolation of user text). ✅
- **Duplicate submissions prevented:** yes, via the atomic status-guarded UPDATE.

**Problems:**
- **Client can access the secret answer** — yes (client-side selection).
- **Refresh exploit / outcome trust** — a user can fabricate `{won, attempts}` within valid ranges; the server does not verify the guessed word. **The server trusts the client's outcome.** (README already flags this as a known limitation.)
- **Error-path info disclosure** — see Bug #2. Raw fatals leak paths/SQL.

**Proposed server-authoritative architecture (for discussion — do NOT implement without approval):**

- **Server picks & stores the answer.** `start.php` selects a random answer from `answers.txt`, stores `answer` on the `games` row (never sent to the client).
- **Server evaluates guesses.** New `POST games/guess.php {game_id, guess}`: validate the guess is in the guess-dictionary, evaluate against the stored answer, append to a server-side guess log, and return the color states. The server decides win/loss and, on the 6th miss, reveals the answer.
- **`complete.php` becomes redundant** (or just reads the server-decided result).
- **Affected files:** `start.php`, new `guess.php`, `complete.php`, `lib/games.php`, `games_setup.sql` (+ `answer VARCHAR(5)`, maybe a `guesses` log/JSON column), `engine.js`/`game.js` (client renders server-returned states instead of computing them).
- **Complexity:** **moderate.** It moves the core loop to the server and adds one request per guess.
- **Risks:** more latency/requests; larger change surface; the current clean "pure engine" design is diluted. For a CSCI 130 scope, a **lighter mitigation** may suffice (see Roadmap P2): keep client evaluation but (a) stop shipping the answer pool as the guess list isn't the issue — rather (b) at minimum move answer selection server-side and have `complete.php` cross-check attempts against a stored answer, or simply document the trade-off. **Recommend discussing scope before building.**

**Committed-credential item (Bug #4):** the `wordle_app` password lives in `sql/setup.sql` (tracked). **Do not rewrite git history or print the secret.** Recommended handling (with your approval): rotate the DB password locally, replace the literal in `setup.sql` with a placeholder + instruction to choose one (mirroring `config.example.php`), and note in the README that the historical value must be considered burned. Since it's a local dev credential for a course project, risk is low, but it shouldn't be the committed source of truth.

---

## 11. Security Concerns (summary)

| # | Concern | Severity | Location |
|---|---|---|---|
| S1 | Server trusts client `won`/`attempts`; answer is client-side | Medium (integrity) | `engine.js:77`, `complete.php:23-31` |
| S2 | Fatal-error stack-trace / path disclosure, HTTP 200 | Medium | `leaderboard.php`, `lib/games.php` |
| S3 | Committed DB password in `setup.sql` (+ history) | Low–Medium | `sql/setup.sql:27` |
| S4 | Self-XSS via `innerHTML` username, no username whitelist | Low | `layout.js:36`, `register.php:21-23` |
| S5 | `Access-Control-Allow-Origin: *` on all endpoints | Low (course scope) | `lib/response.php:11` |
| S6 | JWT lib uses loose `!=` signature compare (not constant-time); alg taken from token header | Low (not exploitable — HMAC-only `sign()`) | `jwt_helper.php:49,67-99` |

**Good practices already present:** `password_hash`/`password_verify`, prepared statements everywhere user input hits SQL, JWT expiry enforced server-side (`lib/auth.php:64`), leaderboard sort whitelist, generic login error (no user enumeration), least-privilege DB user.

---

## 12. Prioritized Improvement Roadmap

> Format per item: **Current → Problem → Proposed → Files → Complexity → Benefit → Deps → Needed for submission?**

### P0 — Critical Gameplay

**P0.1 — Separate answer pool from guess dictionary**
- **Current:** one 503-word list for answers *and* validation (`engine.js:62-63`).
- **Problem:** valid English words (CRANE/SLATE/STARE/ADIEU…) rejected → game feels broken.
- **Proposed:** large guess dictionary (~10k+); keep 503 as answers; enforce `answers ⊆ guesses`. See §5.
- **Files:** `data/` (+`guesses.txt`), `words.php`, `engine.js`, `game.js`, `README.md` (dataset citation).
- **Complexity:** Small. **Benefit:** High — fixes the headline complaint.
- **Deps:** choose dataset (dwyl/english-words Unlicense, or local `/usr/share/dict/words`).
- **Needed for submission? YES.**

### P1 — Core Gameplay Polish

**P1.1 — Tile flip/reveal animation** · Current: instant color · Proposed: sequential CSS flip on reveal · Files: `layout.css`, `view.js` · Small · Medium benefit · no deps · *recommended, not required.*

**P1.2 — Invalid-guess row shake + clearer message** · Current: plain yellow status text · Proposed: CSS shake on the active row + distinct error color/toast · Files: `layout.css`, `view.js`, `game.js` · Small · Medium · *recommended.*

**P1.3 — Transient toast messages** · replace sticky `#status` text for "Not in word list"/"Not enough letters" · Files: `view.js`, `layout.css` · Small · Low–Med · *optional.*

### P2 — Backend / Security / Integrity

**P2.1 — Fix fatal-error leakage** · set a single JSON error handler (or wrap DB calls in try/catch and keep `display_errors` off) so any DB failure returns a clean JSON 500 · Files: `lib/response.php` or `db.php`, `leaderboard.php`, `lib/games.php` · Small · **High** (correctness + security; also makes README's resilience claim true) · **Strongly recommended for submission.**

**P2.2 — Reduce outcome trust** · *(scope TBD with you)* minimal: move answer selection server-side + store it; fuller: server-authoritative `guess.php` (see §10) · Files: `start.php`, `complete.php`/new `guess.php`, `games_setup.sql`, `engine.js` · Moderate · Medium–High integrity · **discuss before building.**

**P2.3 — Credential hygiene** · placeholder in `setup.sql`, rotate local password, README note · Files: `sql/setup.sql`, `README.md` · Small · Medium · *recommended.* **No history rewrite.**

**P2.4 — Username whitelist + safe render** · validate `^[A-Za-z0-9_]{3,20}$` in `register.php`; use `textContent` in `layout.js` · Files: `register.php`, `layout.js` · Small · Low–Med · *recommended.*

### P3 — Visual / UX

**P3.1 Mobile navbar** (wrap or hamburger + a media query) · `layout.css`, maybe `layout.html` · Small–Med · Medium · *recommended.*
**P3.2 Game-over result panel / "Play again"** polish · `play.html`, `view.js`, `layout.css` · Small · Medium · *optional.*
**P3.3 Guess-distribution histogram** in stats · `stats.js`/`stats.php`(+per-attempt counts), `play.html` · Medium · Medium · *optional.*
**P3.4 Keypress "pop" feedback** · `layout.css`, `view.js` · Tiny · Low · *optional.*

### P4 — Nice-to-have

**P4.1** Remove dead files (`constants/index.css`, `index.html`, `js/index.js`) after confirming nothing links them · Tiny · *cleanup.*
**P4.2** Footer year 2024→2026 · `layout.html` · Trivial.
**P4.3** Hard mode / share-grid / daily word · Medium–Large · *out of scope for submission.*

---

## 13. Recommended Implementation Order

1. **P0.1** dictionary split — unblocks real gameplay (do first).
2. **P2.1** JSON error handling — small, removes a real bug + security leak.
3. **P1.2 + P1.1** shake + flip — biggest "feels like Wordle" wins for low effort.
4. **P2.3 / P2.4** credential + username hygiene — quick security tidy-ups.
5. **P3.1** mobile navbar.
6. **P2.2** outcome trust — only after we agree on scope (lighter vs full server-authoritative).
7. **P3/P4** remaining polish and cleanup.

---

## 14. Submission-Readiness Verdict

**Current: NOT READY as a polished, accurate Wordle — but one small fix away from playable.**

- The engine, scoring, win/loss, duplicate handling, input, and reset are all **correct and verified**.
- **P0.1 is the blocker** for a good experience; it is a **small** change.
- **P2.1** (error leakage) should also be fixed before submission — it's small and currently makes a documented claim false.
- Everything else (animations, mobile nav, outcome integrity, histograms) is **quality/polish** that improves the grade but isn't strictly required.
- Live **authenticated** verification (stats/leaderboard/persistence) remains **BLOCKED** pending a DB migration (needs root MySQL). Recommend we run it together against an isolated test DB before final sign-off.

---

## 15. Functionality Matrix

| Area | Item | Status |
|---|---|---|
| Load | Word list endpoint (`words.php`) | PASS |
| Load | Guest game init / render | PASS |
| Load | App console errors | PASS (none) |
| Input | Physical keyboard | PASS |
| Input | On-screen keyboard | PASS |
| Input | Add/remove letters | PASS |
| Input | Incomplete guess rejected (no attempt used) | PASS |
| Input | Invented word rejected | PASS |
| Input | **Valid common word accepted** | **FAIL** (P0) |
| Rules | Correct/present/absent coloring | PASS |
| Rules | Duplicate-letter evaluation | PASS |
| Rules | Keyboard color precedence | PASS |
| Rules | Attempt tracking / 6-guess limit | PASS |
| Rules | Win detection + score (512 @ guess 2) | PASS |
| Rules | Loss detection + answer reveal + score 0 | PASS |
| Flow | New game full reset | PASS |
| Flow | Multiple consecutive games | PASS |
| Flow | Timer start/tick/reset | PASS |
| Flow | Refresh during game (guest) | PASS (by design) |
| Flow | Game-over input lockout | PASS |
| Backend | Auth gates (401) | PASS |
| Backend | Method guards (405) | PASS |
| Backend | Leaderboard bad-sort (400) | PASS |
| Backend | Scoring server-authoritative | PASS |
| Backend | Idempotent complete (409) | PASS (code) |
| Backend | **Leaderboard happy-path error handling** | **FAIL** (leaks stack trace) |
| Backend | Register/login/JWT logic | PASS (code-reviewed) |
| Auth | Live authenticated playthrough | BLOCKED (no `games` table; root needed) |
| Auth | Stats update live | BLOCKED |
| Auth | Leaderboard update live | BLOCKED |
| Auth | Login persistence across refresh/re-login | BLOCKED |
| Security | Outcome trust / client-side answer | FAIL (by design gap) |
| Security | Committed DB credential | FAIL |
| Security | Self-XSS username | PARTIAL (low) |
| UX | Tile flip animation | N/A (not implemented) |
| UX | Invalid-guess shake/toast | N/A (not implemented) |
| UX | Answer reveal after loss | PASS |
| UX | Mobile rendering | NOT TESTED (resize sandboxed; CSS-assessed) |
| UX | Guess-distribution stats | N/A (not implemented) |

---

*End of audit. No application code was changed; the working tree is clean. Awaiting your decision on which roadmap items to implement and whether to stand up an isolated test DB for live authenticated verification.*
