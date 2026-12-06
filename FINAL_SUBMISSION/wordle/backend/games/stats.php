<?php
/**
 * GET /backend/games/stats.php   (Authorization: Bearer <token>)
 * Returns the logged-in player's cumulative statistics, computed from game rows.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/games.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('GET');
$userId = (int) require_auth()->sub;

$sql = "SELECT COALESCE(SUM(score), 0),
               COUNT(*),
               COALESCE(SUM(status IN ('won','lost')), 0),
               COALESCE(SUM(status = 'won'), 0),
               COALESCE(SUM(CASE WHEN status IN ('won','lost') THEN duration_seconds END), 0)
        FROM games WHERE user_id = ?";
$stmt = db_exec($link, $sql, 'i', array($userId));
mysqli_stmt_bind_result($stmt, $score, $played, $completed, $won, $seconds);
mysqli_stmt_fetch($stmt);

send_json(['stats' => [
    'score'         => (int) $score,
    'games_played'  => (int) $played,
    'completed'     => (int) $completed,
    'won'           => (int) $won,
    'total_seconds' => (int) $seconds,
]]);
