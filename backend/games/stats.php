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

send_json(['stats' => user_stats($link, $userId)]);
