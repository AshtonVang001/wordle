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
