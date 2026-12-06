<?php
/**
 * JWT issuing and verification for the auth flow.
 * Wraps the JWT class (jwt_helper.php), which signs/verifies but does not
 * enforce expiry — so we set and check `exp` ourselves here.
 */
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../jwt_helper.php';
require_once __DIR__ . '/response.php';

/** Build a signed token for a logged-in user. */
function issue_token($userId, $username)
{
    $now = time();
    $payload = array(
        'iss'      => JWT_ISSUER,
        'sub'      => $userId,       // subject = user id
        'username' => $username,
        'iat'      => $now,          // issued-at
        'exp'      => $now + JWT_TTL, // expiry
    );
    return JWT::encode($payload, JWT_SECRET, 'HS256');
}

/**
 * Pull the bearer token out of the Authorization header.
 * Returns the raw token string, or null if absent.
 */
function bearer_token()
{
    $headers = function_exists('getallheaders') ? getallheaders() : array();
    $auth = '';
    foreach ($headers as $name => $value) {
        if (strcasecmp($name, 'Authorization') === 0) {
            $auth = $value;
            break;
        }
    }
    // Fallback for server setups that expose it in $_SERVER instead.
    if ($auth === '' && isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $auth = $_SERVER['HTTP_AUTHORIZATION'];
    }
    if (preg_match('/Bearer\s+(.+)/i', $auth, $m)) {
        return trim($m[1]);
    }
    return null;
}

/**
 * Verify the request's bearer token. Returns the decoded payload on success.
 * On any failure (missing, bad signature, expired) sends 401 and stops.
 */
function require_auth()
{
    $token = bearer_token();
    if ($token === null) {
        send_json(['error' => 'Missing authorization token.'], 401);
    }
    try {
        $payload = JWT::decode($token, JWT_SECRET, true, array('HS256'));
    } catch (Exception $e) {
        send_json(['error' => 'Invalid token.'], 401);
    }
    if (!isset($payload->exp) || $payload->exp < time()) {
        send_json(['error' => 'Token has expired.'], 401);
    }
    return $payload;
}
