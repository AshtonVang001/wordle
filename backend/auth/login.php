<?php
/**
 * POST /backend/auth/login.php
 * Body: { "username": "...", "password": "..." }
 * Verifies credentials and returns a JWT on success.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('POST');

$input    = read_json_body();
$username = isset($input['username']) ? trim($input['username']) : '';
$password = isset($input['password']) ? trim($input['password']) : '';

if ($username === '' || $password === '') {
    send_json(['error' => 'Please enter your username and password.'], 422);
}

$sql = 'SELECT id, username, password_hash FROM users WHERE username = ?';
if ($stmt = mysqli_prepare($link, $sql)) {
    mysqli_stmt_bind_param($stmt, 's', $username);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_store_result($stmt);

    if (mysqli_stmt_num_rows($stmt) === 1) {
        mysqli_stmt_bind_result($stmt, $id, $dbUsername, $hash);
        mysqli_stmt_fetch($stmt);

        if (password_verify($password, $hash)) {
            mysqli_stmt_close($stmt);
            mysqli_close($link);

            $token = issue_token($id, $dbUsername);
            send_json([
                'token' => $token,
                'user'  => ['id' => $id, 'username' => $dbUsername],
            ]);
        }
    }
    mysqli_stmt_close($stmt);
}

mysqli_close($link);
// Same message whether the username or password was wrong — avoids leaking
// which usernames exist.
send_json(['error' => 'Invalid username or password.'], 401);
