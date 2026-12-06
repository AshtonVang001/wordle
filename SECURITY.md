# Security notes

## Secrets and configuration

- Real secrets live only in `backend/config.php` (DB password + `JWT_SECRET`),
  which is **gitignored** and never committed. Copy it from
  `backend/config.example.php` and fill in your own values.
- `backend/sql/setup.sql` ships a **placeholder** DB password
  (`CHANGE_ME_choose_a_strong_password`). Choose a strong value and use the same
  one in `config.php`.

## Credentials previously committed to Git history

An earlier `FINAL_SUBMISSION/wordle/backend/config.php` was committed (added in
commit `5dbc408`, later removed when that directory was deleted in `f4e8966`).
That file contained a real DB password and a real `JWT_SECRET`. An older DB
password also appeared in `backend/sql/setup.sql`.

**These historical values must be treated as compromised.** Because rewriting
published Git history is out of scope here (and was explicitly disallowed), the
old values remain reachable in history and must simply never be used again.

Good news, verified during this work: the **current** live secrets in
`backend/config.php` are **different** from every value found in history (the DB
password and the JWT secret have already been rotated), so there is no active
exposure. No further action is required unless you reuse an old value.

## If you ever need to rotate (manual, requires MySQL root)

> These steps change live credentials, so they are left for a human to run.
> Do not reuse any value that has appeared in Git history.

```sql
-- Rotate the application DB user's password (run as MySQL root):
ALTER USER 'wordle_app'@'localhost' IDENTIFIED BY '<new-strong-password>';
FLUSH PRIVILEGES;
```

```php
// Then update backend/config.php to match:
define('DB_PASSWORD', '<new-strong-password>');
// And rotate the JWT secret (invalidates existing tokens -> users re-login):
define('JWT_SECRET', '<output of: openssl rand -hex 32>');
```

## Other protections in place

- Passwords hashed with `password_hash()` (bcrypt); never logged or stored in
  plaintext. Usernames restricted to `^[A-Za-z0-9_]{3,20}$` on both client and
  server; rendered with `textContent` (no HTML injection).
- JWTs are verified with a pinned algorithm allow-list (`HS256`) and a
  constant-time signature comparison (`hash_equals`); expiry enforced server-side.
- All SQL uses prepared statements; leaderboard sort fields are whitelisted.
- Uncaught server errors return a generic JSON 500; stack traces, SQL, and file
  paths are written only to the server log, never to the client.
- Per the course spec (§11), game evaluation runs client-side; the server
  recomputes the score, validates ownership and state transitions, and rejects
  duplicate completion, but does not re-verify the guessed word.
