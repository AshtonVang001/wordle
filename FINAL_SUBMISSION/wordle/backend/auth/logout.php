<?php
/**
 * POST /backend/auth/logout.php
 * JWTs are stateless, so there is no server-side session to destroy — the
 * client simply discards its stored token. This endpoint exists so the
 * frontend has a single place to call and can be extended later (e.g. a
 * server-side token blacklist) without changing the client.
 */
require_once __DIR__ . '/../lib/response.php';

api_headers();
require_method('POST');

send_json(['ok' => true]);
