# Project file map: who made what, and why

Authors: **Ashish** (HTML/CSS pages, server-side game logic) and **Ashton** (JavaScript game, authentication).
Ownership below follows the team's agreed split and commit messages. Confirm any row with
`git log --format="%an" -- <path>` before submitting.

## Frontend pages (`frontend/pages/`)
| File | Author | Purpose |
|---|---|---|
| home.html | Ashish | landing page with hero, how-to-play summary, links to all pages |
| howToPlay.html | Ashish | quick examples and tips for new players |
| rules.html | Ashish | full rules: objective, colors, repeated letters, scoring table, end conditions |
| play.html | Ashish (HTML), Ashton (script) | game page: board, keyboard, timer, status, summary, stats panel |
| leaderboard.html | Ashish | sortable table of players (needs leaderboard.js) |
| creator.html | Ashish | team members, roles, contributions |
| about.html | Ashish | project background |
| login.html, register.html | Ashton (forms and auth wiring) | account forms driven by authForm.js |

## Frontend JavaScript and layout (`frontend/js/`, `layout/`, `constants/`)
| File | Author | Purpose |
|---|---|---|
| js/game.js | Ashton (+ small `[server]` changes by Ashish) | game controller: input, submit, end of game, server saving |
| js/game/engine.js | Ashton | rules: guesses, letter evaluation, scoring |
| js/game/view.js | Ashton | draws tiles, keyboard states, status, summary |
| js/game/timer.js | Ashton | elapsed-time timer |
| js/game/words.js | Ashton | built-in word list (no longer used once the server list loads) |
| js/api.js | Ashton | API helper, JWT token storage, auth calls |
| js/auth/authForm.js | Ashton | login and register form behavior and validation messages |
| js/layout/layout.js, layout/layout.html | Ashton | shared header, navbar login state, footer |
| js/gameApi.js | Ashish | word-list, start/complete game, and stats calls |
| js/stats.js | Ashish | shows cumulative stats for logged-in players |
| js/leaderboard.js | Ashish | loads rows, sorts columns, shows sort direction |
| constants/layout.css, constants/index.css | Ashton | site styling |
| index.html, js/index.js | Ashton | original starter home page |
| instruction to be pushed.pdf | Ashish | handoff notes: element IDs and states for the JS |

## Backend (`backend/`)
| File | Author | Purpose |
|---|---|---|
| auth/register.php, login.php, logout.php, me.php | Ashton | accounts: hashed passwords, JWT login, current user |
| jwt_helper.php, lib/auth.php | Ashton | token signing, verification, `require_auth()` |
| lib/response.php, db.php, config.example.php | Ashton | JSON helpers, DB connection, config template |
| sql/setup.sql | Ashton | database, `users` table, app database user |
| words.php, data/words.txt | Ashish | validated five-letter word list endpoint |
| games/start.php | Ashish | create a game record, abandon unfinished ones |
| games/complete.php | Ashish | validate and record a finished game once; server recomputes score |
| games/stats.php | Ashish | cumulative stats for the logged-in player |
| leaderboard.php | Ashish | public leaderboard with whitelisted sorting |
| lib/games.php | Ashish | scoring function, max duration, safe query helper |
| sql/games_setup.sql | Ashish | `games` table |

## Docs
| File | Author | Purpose |
|---|---|---|
| README.md | Ashish | setup, API table, statistics definitions, test plan |
| PROJECT_FILES.md | Ashish | this file |
