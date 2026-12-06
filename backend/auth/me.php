<?php
/**
 * GET /backend/auth/me.php   (Authorization: Bearer <token>)
 * Returns the current user and their cumulative statistics if the token is
 * valid. Used to check login state and to populate the stats panel.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/games.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('GET');

$payload = require_auth();
$userId  = (int) $payload->sub;

send_json([
    'user' => [
        'id'       => $userId,
        'username' => $payload->username,
    ],
    'stats' => user_stats($link, $userId),
]);
