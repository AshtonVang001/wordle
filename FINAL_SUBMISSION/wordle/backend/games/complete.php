<?php
/**
 * POST /backend/games/complete.php   (Authorization: Bearer <token>)
 * Body: { "game_id": 12, "won": true, "attempts": 3, "duration_seconds": 41 }
 * Validates the claim, recomputes the score on the server, and records the
 * result exactly once. The client never supplies a score or a total.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/games.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('POST');
$userId = (int) require_auth()->sub;

$in       = read_json_body();
$gameId   = isset($in['game_id']) ? $in['game_id'] : null;
$won      = isset($in['won']) ? $in['won'] : null;
$attempts = isset($in['attempts']) ? $in['attempts'] : null;
$seconds  = isset($in['duration_seconds']) ? $in['duration_seconds'] : null;

if (!is_int($gameId) || !is_bool($won) || !is_int($attempts) || !is_int($seconds)) {
    send_json(['error' => 'Invalid request.'], 400);
}
if ($attempts < 1 || $attempts > 6 || (!$won && $attempts !== 6)) {
    send_json(['error' => 'Invalid number of attempts.'], 400);
}
if ($seconds < 0 || $seconds > MAX_GAME_SECONDS) {
    send_json(['error' => 'Invalid game duration.'], 400);
}

// Ownership check: the game must exist and belong to this player.
$stmt = db_exec($link, 'SELECT user_id FROM games WHERE id = ?', 'i', array($gameId));
mysqli_stmt_bind_result($stmt, $ownerId);
if (!mysqli_stmt_fetch($stmt)) {
    send_json(['error' => 'Game not found.'], 404);
}
mysqli_stmt_close($stmt);
if ((int) $ownerId !== $userId) {
    send_json(['error' => 'Not your game.'], 403);
}

// One atomic UPDATE: only an in_progress game can be completed, so a repeat changes 0 rows.
$score  = score_for($won, $attempts);
$status = $won ? 'won' : 'lost';
$stmt = db_exec(
    $link,
    "UPDATE games SET status = ?, attempts_used = ?, score = ?, duration_seconds = ?, completed_at = NOW()
     WHERE id = ? AND user_id = ? AND status = 'in_progress'",
    'siiiii',
    array($status, $attempts, $score, $seconds, $gameId, $userId)
);
if (mysqli_stmt_affected_rows($stmt) !== 1) {
    send_json(['error' => 'This game was already completed.'], 409);
}

send_json(['ok' => true, 'status' => $status, 'score' => $score]);
