-- Game records. Run once as MySQL root, AFTER backend/sql/setup.sql:
--   mysql -u root -p < backend/sql/games_setup.sql
-- The existing wordle_app user already has SELECT/INSERT/UPDATE/DELETE on wordle.*
USE wordle;

CREATE TABLE IF NOT EXISTS games (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          INT UNSIGNED NOT NULL,
  started_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at     TIMESTAMP    NULL,
  status           ENUM('in_progress','won','lost','abandoned') NOT NULL DEFAULT 'in_progress',
  attempts_used    TINYINT UNSIGNED NULL,
  score            INT UNSIGNED NOT NULL DEFAULT 0,
  duration_seconds INT UNSIGNED NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_games_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_games_attempts CHECK (attempts_used IS NULL OR attempts_used BETWEEN 1 AND 6),
  INDEX idx_games_user_status (user_id, status)
) ENGINE=InnoDB;
