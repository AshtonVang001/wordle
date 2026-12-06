<?php
/** Helpers shared by the game endpoints. */
require_once __DIR__ . '/response.php';

/** Instructor-approved maximum game length in seconds (confirm the real value). */
define('MAX_GAME_SECONDS', 3600);

/** Score for a game: 1024 / 2^(n-1) for a win on trial n (1..6), else 0. */
function score_for($won, $attempts)
{
    if (!$won || $attempts < 1 || $attempts > 6) {
        return 0;
    }
    return 1024 >> ($attempts - 1);
}

/** Cumulative statistics for a player, computed from game rows. */
function user_stats($link, $userId)
{
    $sql = "SELECT COALESCE(SUM(score), 0),
                   COUNT(*),
                   COALESCE(SUM(status IN ('won','lost')), 0),
                   COALESCE(SUM(status = 'won'), 0),
                   COALESCE(SUM(CASE WHEN status IN ('won','lost') THEN duration_seconds END), 0)
            FROM games WHERE user_id = ?";
    $stmt = db_exec($link, $sql, 'i', array($userId));
    mysqli_stmt_bind_result($stmt, $score, $played, $completed, $won, $seconds);
    mysqli_stmt_fetch($stmt);
    mysqli_stmt_close($stmt);
    return array(
        'score'         => (int) $score,
        'games_played'  => (int) $played,
        'completed'     => (int) $completed,
        'won'           => (int) $won,
        'total_seconds' => (int) $seconds,
    );
}

/** Prepare + bind + execute a parameterized statement; fail safely as JSON. */
function db_exec($link, $sql, $types = '', $params = array())
{
    $stmt = mysqli_prepare($link, $sql);
    if (!$stmt) {
        send_json(['error' => 'Database error.'], 500);
    }
    if ($types !== '') {
        mysqli_stmt_bind_param($stmt, $types, ...$params);
    }
    if (!mysqli_stmt_execute($stmt)) {
        send_json(['error' => 'Database error.'], 500);
    }
    return $stmt;
}
