<?php
/**
 * GET /backend/leaderboard.php?sort=score&dir=desc   (public)
 * One row per player. sort: username|score|games_played|total_seconds|completed.
 * Sort field and direction are checked against a whitelist, never put in SQL raw.
 */
require_once __DIR__ . '/lib/response.php';
require_once __DIR__ . '/lib/games.php';
require_once __DIR__ . '/db.php';

api_headers();
require_method('GET');

$columns = array(
    'username'      => 'username',
    'score'         => 'score',
    'games_played'  => 'games_played',
    'total_seconds' => 'total_seconds',
    'completed'     => 'completed',
);
$sort = isset($_GET['sort']) ? $_GET['sort'] : 'score';
$dir  = isset($_GET['dir']) ? strtolower($_GET['dir']) : 'desc';
if (!isset($columns[$sort]) || ($dir !== 'asc' && $dir !== 'desc')) {
    send_json(['error' => 'Invalid sort field or direction.'], 400);
}
$direction = $dir === 'asc' ? 'ASC' : 'DESC';

// Tie-breakers: completed games desc, total time asc, username asc.
$sql = "SELECT u.username,
               COALESCE(SUM(g.score), 0) AS score,
               COUNT(g.id) AS games_played,
               COALESCE(SUM(g.status IN ('won','lost')), 0) AS completed,
               COALESCE(SUM(CASE WHEN g.status IN ('won','lost') THEN g.duration_seconds END), 0) AS total_seconds
        FROM users u LEFT JOIN games g ON g.user_id = u.id
        GROUP BY u.id, u.username
        ORDER BY {$columns[$sort]} {$direction}, completed DESC, total_seconds ASC, username ASC";
$result = mysqli_query($link, $sql);
if (!$result) {
    send_json(['error' => 'Database error.'], 500);
}

$rows = array();
while ($r = mysqli_fetch_assoc($result)) {
    $rows[] = array(
        'username'      => $r['username'],
        'score'         => (int) $r['score'],
        'games_played'  => (int) $r['games_played'],
        'total_seconds' => (int) $r['total_seconds'],
        'completed'     => (int) $r['completed'],
    );
}
send_json(['rows' => $rows]);
