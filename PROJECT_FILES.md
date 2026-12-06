# Project file map: who made what, and why

Authors: **Ashton** (JavaScript game, authentication, project setup) and
**Ashish** (HTML/CSS pages, server-side game logic & leaderboard).
Ownership follows the team's agreed split and the commit history. Confirm any row
with `git log --format="%an" -- <path>`.

## Frontend pages (`frontend/pages/`)
| File | Author | Purpose |
|---|---|---|
| home.html | Ashish | landing page with hero, how-to-play summary, links to all pages |
| howToPlay.html | Ashish | quick examples and tips for new players |
| rules.html | Ashish | full rules: objective, colors, repeated letters, scoring table, end conditions |
| play.html | Ashish (HTML), Ashton (script) | game page: board, keyboard, timer, status, summary, stats panel |
| leaderboard.html | Ashish | sortable table of players (uses leaderboard.js) |
| creator.html | Ashish | team members, roles, contributions |
| about.html | Ashish | project background |
| login.html, register.html | Ashton | account forms driven by authForm.js |

## Frontend JavaScript and layout (`frontend/js/`, `layout/`, `constants/`)
| File | Author | Purpose |
|---|---|---|
| js/game.js | Ashton (+ `[server]` save hooks by Ashish) | game controller: input, submit, end of game, server saving |
| js/game/engine.js | Ashton | rules: guesses, letter evaluation, scoring |
| js/game/view.js | Ashton | draws tiles, keyboard states, status, summary |
| js/game/timer.js | Ashton | elapsed-time timer |
| js/api.js | Ashton | API helper, JWT token storage, auth calls |
| js/auth/authForm.js | Ashton | login and register form behavior and validation messages |
| js/layout/layout.js, layout/layout.html | Ashton | shared header, navbar login state, footer |
| js/gameApi.js | Ashish | word-list, start/complete game, and stats calls |
| js/stats.js | Ashish | shows cumulative stats for logged-in players |
| js/leaderboard.js | Ashish | loads rows, sorts columns, shows sort direction |
| constants/layout.css | Ashton | site styling (animations, responsive nav, a11y cues) |
| index.html | Ashton | root redirect to pages/home.html |

> The word data loads from the server (`words.php` → `data/answers.txt` +
> `data/guesses.txt`), so no word list is embedded in the JavaScript. The engine
> draws targets from the 503-word answer pool and validates guesses against the
> 15,921-word dictionary. The empty `constants/index.css` and unused
> `js/index.js` were removed during this cleanup.

## Backend (`backend/`)
| File | Author | Purpose |
|---|---|---|
| auth/register.php, login.php, logout.php, me.php | Ashton | accounts: hashed passwords, JWT login, current user |
| jwt_helper.php, lib/auth.php | Ashton | token signing, verification, `require_auth()` |
| lib/response.php, db.php, config.example.php | Ashton | JSON helpers, DB connection, config template |
| sql/setup.sql | Ashton | database, `users` table, app database user |
| words.php, data/answers.txt, data/guesses.txt | Ashish | validated five-letter datasets endpoint ({answers, guesses}); DATASETS.md documents source/license |
| games/start.php | Ashish | create a game record, abandon unfinished ones |
| games/complete.php | Ashish | validate and record a finished game once; server recomputes score |
| games/stats.php | Ashish | cumulative stats for the logged-in player |
| leaderboard.php | Ashish | public leaderboard with whitelisted sorting |
| lib/games.php | Ashish | scoring function, max duration, safe query helper |
| sql/games_setup.sql | Ashish | `games` table |

## Tests & docs
| File | Author | Purpose |
|---|---|---|
| tests/engine.test.mjs | integration | Node regression tests for the game engine |
| README.md | both | setup, API table, statistics definitions, test plan |
| PROJECT_FILES.md | both | this file |
