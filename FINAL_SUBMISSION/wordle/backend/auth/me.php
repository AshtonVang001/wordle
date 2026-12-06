<?php
/**
 * GET /backend/auth/me.php   (Authorization: Bearer <token>)
 * Returns the current user if the token is valid. Used to check login state.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';

api_headers();
require_method('GET');

$payload = require_auth();

send_json([
    'user' => [
        'id'       => $payload->sub,
        'username' => $payload->username,
    ],
]);
