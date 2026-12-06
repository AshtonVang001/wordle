<?php
/**
 * POST /backend/games/start.php   (Authorization: Bearer <token>)
 * Abandons any unfinished game of this player, creates a new in_progress
 * game, and returns { "game_id": N }.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/games.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('POST');
$userId = (int) require_auth()->sub;

mysqli_begin_transaction($link);
db_exec($link, "UPDATE games SET status = 'abandoned' WHERE user_id = ? AND status = 'in_progress'", 'i', array($userId));
db_exec($link, 'INSERT INTO games (user_id) VALUES (?)', 'i', array($userId));
$gameId = mysqli_insert_id($link);
mysqli_commit($link);

send_json(['game_id' => $gameId], 201);
