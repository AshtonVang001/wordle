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
│   ├── sql/                 setup.sql (users + app user), games_setup.sql (games)
│   ├── data/words.txt       five-letter word list (source of truth)
│   ├── words.php            validated word-list endpoint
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
│   ├── constants/           layout.css, index.css
│   └── layout/              shared header/footer
└── tests/engine.test.mjs    Node regression tests for the game engine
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
4. **Word list:** `backend/data/words.txt`, one word per line. The server
   lowercases, de-duplicates, and drops anything that is not exactly five letters.
   Edit that file to change the list. *(Dataset source: fill in citation.)*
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
| `GET /backend/words.php` | no | validated five-letter word list |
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

- Passwords are stored with `password_hash()`; auth uses signed JWTs with expiry.
- All user-supplied values in SQL use prepared statements; leaderboard sort
  fields are whitelisted (never interpolated raw).
- The score is server-authoritative. **Known limitation:** because guess
  evaluation runs client-side, the server trusts the reported `won`/`attempts`
  (it validates their ranges but does not re-verify the guessed word). Making the
  server fully authoritative over the *outcome* would require server-side guess
  checking — out of scope for this course project.
