# Database schema

Database: `wordle` (MySQL 8 / InnoDB, `utf8mb4`). Create the tables by running,
as MySQL root:

```sh
mysql -u root -p < backend/sql/setup.sql        # database, users, app DB user
mysql -u root -p < backend/sql/games_setup.sql  # games
```

Both scripts use `CREATE ... IF NOT EXISTS`, so they are safe to re-run and never
touch existing data.

## Entity-relationship overview

```
┌─────────────────────────────┐          ┌──────────────────────────────────────┐
│            users            │          │                games                 │
├─────────────────────────────┤          ├──────────────────────────────────────┤
│ id            PK  UINT AI    │ 1      * │ id              PK  UINT AI          │
│ username      UNIQUE VARCHAR │──────────│ user_id         FK → users.id        │
│ password_hash VARCHAR(255)   │          │ started_at      TIMESTAMP            │
│ created_at    TIMESTAMP      │          │ completed_at    TIMESTAMP NULL       │
└─────────────────────────────┘          │ status          ENUM(...)            │
                                          │ attempts_used   TINYINT NULL (1..6)  │
    One user has many games.              │ score           UINT DEFAULT 0       │
    FK uses ON DELETE CASCADE.            │ duration_seconds UINT NULL           │
                                          └──────────────────────────────────────┘
```

## `users`

| Column | Type | Notes |
|---|---|---|
| `id` | INT UNSIGNED, PK, AUTO_INCREMENT | surrogate key |
| `username` | VARCHAR(50), UNIQUE | login name; app restricts to `^[A-Za-z0-9_]{3,20}$` |
| `password_hash` | VARCHAR(255) | `password_hash()` (bcrypt) output; never plaintext |
| `created_at` | TIMESTAMP, default `CURRENT_TIMESTAMP` | account creation |

## `games`

| Column | Type | Notes |
|---|---|---|
| `id` | INT UNSIGNED, PK, AUTO_INCREMENT | game record id |
| `user_id` | INT UNSIGNED, FK → `users.id` | owner; `ON DELETE CASCADE` |
| `started_at` | TIMESTAMP, default `CURRENT_TIMESTAMP` | set by `games/start.php` |
| `completed_at` | TIMESTAMP, NULL | set once by `games/complete.php` |
| `status` | ENUM(`in_progress`,`won`,`lost`,`abandoned`) | state machine |
| `attempts_used` | TINYINT UNSIGNED, NULL | 1–6 (CHECK constraint); NULL until completed |
| `score` | INT UNSIGNED, default 0 | server-recomputed: `1024 >> (attempts-1)` on a win, else 0 |
| `duration_seconds` | INT UNSIGNED, NULL | elapsed seconds; range-validated (0..3600) |

Index: `idx_games_user_status (user_id, status)` for fast per-player lookups and
the "abandon my open game" update in `start.php`.

## How statistics are derived (no cached totals; computed from rows)

| Statistic | Query |
|---|---|
| Cumulative score | `SUM(score)` |
| Games played | `COUNT(*)` (all started games) |
| Completed games | `SUM(status IN ('won','lost'))` |
| Games won | `SUM(status = 'won')` |
| Total time played | `SUM(duration_seconds) WHERE status IN ('won','lost')` |

Abandoned and in-progress games add 0 score and 0 completed-time. Because totals
are always computed from the `games` rows, history and aggregates can never
disagree.

## State transitions

```
start.php:     (any in_progress for user) → abandoned ;  INSERT new row → in_progress
complete.php:  in_progress → won | lost   (atomic UPDATE ... WHERE status='in_progress';
                                            a repeat affects 0 rows → HTTP 409)
```
