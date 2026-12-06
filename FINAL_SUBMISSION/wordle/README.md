# Wordle - CSci 130 Group Project (Fall 2026)

Browser game (HTML/CSS/JS) + PHP/MySQL backend. Authors: [Your Name], Ashton Vang.

## Setup
1. Prerequisites: PHP 8+, MySQL/MariaDB, Apache (or `php -S localhost:8000` from the project root).
2. Database (run as MySQL root, in this order):
   `mysql -u root -p < backend/sql/setup.sql` then `mysql -u root -p < backend/sql/games_setup.sql`
3. `cp backend/config.example.php backend/config.php` and fill in the DB password and a long random `JWT_SECRET`.
4. Word list: `backend/data/words.txt` (one word per line). The server lowercases, de-duplicates and rejects anything that is not exactly five letters. To change the list, edit that file. **Dataset source/citation: [fill in where the word list came from].**
5. Open `http://localhost/wordle/frontend/pages/home.html (XAMPP) or http://localhost:8000/frontend/pages/home.html (php -S)`.

## API (all JSON, `Authorization: Bearer <token>` where marked)
| Route | Auth | Purpose |
|---|---|---|
| GET /backend/words.php | no | validated five-letter word list |
| POST /backend/auth/register.php, login.php, logout.php | no | accounts (JWT) |
| GET /backend/auth/me.php | yes | current user |
| POST /backend/games/start.php | yes | abandon unfinished game, create new, returns `game_id` |
| POST /backend/games/complete.php | yes (owner) | body `{game_id, won, attempts, duration_seconds}`; server recomputes score; 409 if already completed |
| GET /backend/games/stats.php | yes | score, games played, completed, won, total seconds |
| GET /backend/leaderboard.php?sort=&dir= | no | one row per player; sort whitelist, 400 on bad input |

Statistics definitions: games played = all started games; completed = won or lost; total time = completed games only; abandoned games add nothing.

## Test plan (record result + screenshot for each)
| Area | Cases |
|---|---|
| Scoring | win on trial 1-6 = 1024/512/256/128/64/32; loss = 0; cumulative total on Play page |
| Letter evaluation | all correct, all absent, misplaced, repeated letters in guess and in target |
| Input | too short, too long, non-letters, word not in list, physical + on-screen keyboard |
| Auth | register, login, duplicate username, wrong password, logout, `games/start.php` without token -> 401 |
| Persistence | stats survive refresh and re-login; repeating `complete.php` -> 409; another user's game id -> 403 |
| Leaderboard | each column asc/desc, time sorts by seconds, tie-breakers, `?sort=bad` -> 400 |
| Resilience | rename `words.txt` -> game shows word-list error; stop MySQL -> JSON 500, page stays usable |
