-- Wordle auth database setup.
-- Run once as the MySQL root (admin) user:
--   mysql -u root -p < backend/sql/setup.sql
--
-- This creates the database, the `users` table used by the JWT auth flow,
-- and a dedicated low-privilege application user that the PHP backend
-- connects as (never connect the app as root).

CREATE DATABASE IF NOT EXISTS wordle
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE wordle;

-- Accounts. Passwords are stored as PHP password_hash() output, never plaintext.
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(50)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB;

-- Dedicated application user. Choose a strong password and use the SAME value
-- in backend/config.php (DB_PASSWORD). Never commit a real password here.
CREATE USER IF NOT EXISTS 'wordle_app'@'localhost'
  IDENTIFIED BY 'CHANGE_ME_choose_a_strong_password';

-- The app only needs row-level CRUD on this one database.
GRANT SELECT, INSERT, UPDATE, DELETE ON wordle.* TO 'wordle_app'@'localhost';

FLUSH PRIVILEGES;
