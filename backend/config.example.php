<?php
/**
 * Template config. Copy this to `config.php` and fill in real values:
 *
 *   cp backend/config.example.php backend/config.php
 *
 * `config.php` holds the DB password and JWT secret, so it is gitignored and
 * must never be committed. This template is safe to commit.
 */

/* MySQL connection (the dedicated app user created by sql/setup.sql). */
define('DB_SERVER',   'localhost');
define('DB_USERNAME', 'wordle_app');
define('DB_PASSWORD', 'your-app-db-password');
define('DB_NAME',     'wordle');

/* JWT signing. Use a long random string, e.g. `openssl rand -hex 32`. */
define('JWT_SECRET', 'replace-with-a-long-random-secret');
define('JWT_ISSUER', 'wordle');
define('JWT_TTL',    3600); // token lifetime in seconds (1 hour)
