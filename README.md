# Wordle — CSci 130 Group Project (Fall 2026)

A multi-page Wordle web app: a browser game (HTML/CSS/JavaScript) backed by a
PHP/MySQL API with user accounts, saved statistics, and a sortable leaderboard.

**Authors:** Ashton Vang (JavaScript game, authentication, project setup) and
Ashish Pathak (HTML/CSS pages, server-side game logic & leaderboard).
See [PROJECT_FILES.md](PROJECT_FILES.md) for the full contribution map.

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules + AJAX/`fetch`), PHP 8, MySQL 8,
JWT auth. No frameworks or build step.

## Project structure

```
wordleProject/
├── backend/                 PHP JSON API
│   ├── auth/                register, login, logout, me (JWT)
│   ├── games/               start, complete, stats  (server-authoritative scoring)
│   ├── lib/                 response, auth, games helpers
│   ├── sql/                 setup.sql (users + app user), games_setup.sql (games),
│   │                        SCHEMA.md (ER description)
│   ├── data/                answers.txt (503 target pool), guesses.txt (15,921
│   │                        accepted guesses), DATASETS.md (source + license)
│   ├── words.php            validated word-datasets endpoint ({answers, guesses})
│   ├── leaderboard.php      public leaderboard endpoint
│   ├── db.php, config.example.php, jwt_helper.php
│   └── config.php           local secrets (gitignored; copy from the example)
├── frontend/
│   ├── pages/               home, play, rules, howToPlay, leaderboard, creator,
│   │                        about, login, register
│   ├── js/                  api.js, gameApi.js, leaderboard.js, stats.js
│   │   ├── game/            engine.js, view.js, timer.js  (pure game logic + DOM)
│   │   ├── auth/            authForm.js
│   │   └── layout/          layout.js
│   ├── constants/           layout.css
│   └── layout/              shared header/footer
├── tests/engine.test.mjs    Node regression tests for the game engine
├── SECURITY.md              secrets handling + credential-rotation notes
├── SPEC_COMPLIANCE.md       requirement-by-requirement rubric matrix
└── GAMEPLAY_AUDIT.md        pre-work audit findings
```

## Setup

1. **Prerequisites:** PHP 8+, MySQL 8+ (or MariaDB). Serve with Apache/XAMPP or
   PHP's built-in server.
2. **Database** (run as MySQL root, in this order):
   ```sh
   mysql -u root -p < backend/sql/setup.sql        # database, users table, app user
   mysql -u root -p < backend/sql/games_setup.sql  # games table
   ```
   > `games_setup.sql` is the migration added for the game/leaderboard feature.
   > Run it once against an existing install. It only uses `CREATE TABLE IF NOT
   > EXISTS`, so it never touches existing data.
3. **Config:** `cp backend/config.example.php backend/config.php` and fill in the
   DB password (must match `setup.sql`) and a long random `JWT_SECRET`.
   `config.php` is gitignored — never commit real secrets.
4. **Word datasets:** two files in `backend/data/`, one word per line:
   `answers.txt` (the 503-word target pool) and `guesses.txt` (the 15,921-word
   accepted-guess dictionary). The server lowercases, de-duplicates, drops
   anything not exactly five letters a-z, and unions the answers into the guesses
   so every answer is always a valid guess. Source, license, and the
   regeneration/import procedure are documented in
   [`backend/data/DATASETS.md`](backend/data/DATASETS.md).
5. **Run:**
   ```sh
   php -S localhost:8000      # from the project root
   ```
   then open `http://localhost:8000/frontend/pages/home.html`.
   (Under XAMPP in `htdocs/wordle`, use
   `http://localhost/wordle/frontend/pages/home.html` — `API_BASE` auto-detects
   the subfolder.)

## API

All responses are JSON. Routes marked **yes** require `Authorization: Bearer <token>`.

| Route | Auth | Purpose |
|---|---|---|
| `GET /backend/words.php` | no | validated five-letter datasets: `{answers, guesses}` |
| `POST /backend/auth/register.php` · `login.php` · `logout.php` | no | accounts (returns JWT) |
| `GET /backend/auth/me.php` | yes | current user |
| `POST /backend/games/start.php` | yes | abandon any unfinished game, create a new one, return `game_id` |
| `POST /backend/games/complete.php` | yes (owner) | body `{game_id, won, attempts, duration_seconds}`; server recomputes the score; `409` if already completed |
| `GET /backend/games/stats.php` | yes | score, games played, completed, won, total seconds |
| `GET /backend/leaderboard.php?sort=&dir=` | no | one row per player; `sort` is whitelisted, `400` on bad input |

**Scoring:** a win on guess *n* earns `1024 / 2^(n-1)` (1024/512/256/128/64/32);
an unsolved game earns 0. The score is computed on the **server** in
`complete.php` — the client never submits a score.

**Statistics:** games played = all started games; completed = won or lost;
total time = completed games only; abandoned games add nothing.

## Testing

- **Engine regression tests:** `node tests/engine.test.mjs`
  (letter evaluation incl. duplicate-letter edge cases, win/lose, scoring, input rejection).
- **Backend / endpoints:** see the test plan below; verified end-to-end against an
  isolated throwaway MySQL instance so no real data is touched.

| Area | Cases |
|---|---|
| Scoring | win on trial 1–6 = 1024…32; loss = 0; cumulative total on Play page |
| Letter evaluation | all correct, all absent, misplaced, repeated letters in guess and target |
| Input | too short, too long, non-letters, word not in list, physical + on-screen keyboard |
| Auth | register, login, duplicate username, wrong password, logout, `games/start.php` without token → 401 |
| Persistence | stats survive refresh and re-login; repeating `complete.php` → 409; another user's game id → 403/404 |
| Leaderboard | each column asc/desc, time sorts by seconds, tie-breakers, `?sort=bad` → 400 |
| Resilience | rename `words.txt` → word-list error; stop MySQL → JSON 500, page stays usable |

## Security notes

- Passwords are stored with `password_hash()`; auth uses signed JWTs with expiry,
  a pinned algorithm allow-list (HS256), and constant-time signature comparison.
- Usernames are restricted to `^[A-Za-z0-9_]{3,20}$` (client + server) and are
  rendered with `textContent`, so they cannot inject HTML.
- All user-supplied values in SQL use prepared statements; leaderboard sort
  fields are whitelisted (never interpolated raw).
- Uncaught server errors return a generic JSON 500; stack traces, SQL, and file
  paths are logged server-side only, never sent to the client.
- Secrets live only in the gitignored `config.php`. See
  [`SECURITY.md`](SECURITY.md) for credential handling and rotation notes.
- The score is server-authoritative. **Known limitation (allowed by the course
  spec §11):** guess evaluation runs client-side, so the server trusts the
  reported `won`/`attempts` (it validates their ranges, ownership, and state
  transitions, and rejects duplicate completion, but does not re-verify the
  guessed word). Full server authority over the *outcome* is explicitly not
  required for this project.
