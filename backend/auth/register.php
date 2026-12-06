<?php
/**
 * POST /backend/auth/register.php
 * Body: { "username": "...", "password": "...", "confirm_password": "..." }
 * Creates an account and returns a JWT so the user is logged in right away.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../db.php';

api_headers();
require_method('POST');

$input = read_json_body();
$username         = isset($input['username']) ? trim($input['username']) : '';
$password         = isset($input['password']) ? trim($input['password']) : '';
$confirm_password = isset($input['confirm_password']) ? trim($input['confirm_password']) : '';

// Validate input, collecting one message per field.
$errors = array();
if ($username === '') {
    $errors['username'] = 'Please enter a username.';
} elseif (!preg_match('/^[A-Za-z0-9_]{3,20}$/', $username)) {
    $errors['username'] = 'Username must be 3-20 letters, digits, or underscores.';
}
if ($password === '') {
    $errors['password'] = 'Please enter a password.';
} elseif (strlen($password) < 6) {
    $errors['password'] = 'Password must have at least 6 characters.';
}
// confirm_password is optional; only checked when the client sends it.
if ($confirm_password !== '' && $password !== $confirm_password) {
    $errors['confirm_password'] = 'Passwords did not match.';
}

if (!empty($errors)) {
    send_json(['error' => 'Validation failed.', 'fields' => $errors], 422);
}

// Reject duplicate usernames up front (also guarded by the UNIQUE index).
$sql = 'SELECT id FROM users WHERE username = ?';
if ($stmt = mysqli_prepare($link, $sql)) {
    mysqli_stmt_bind_param($stmt, 's', $username);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_store_result($stmt);
    if (mysqli_stmt_num_rows($stmt) > 0) {
        mysqli_stmt_close($stmt);
        send_json(['error' => 'Validation failed.', 'fields' => ['username' => 'This username is already taken.']], 409);
    }
    mysqli_stmt_close($stmt);
}

// Insert the new user with a hashed password.
$sql = 'INSERT INTO users (username, password_hash) VALUES (?, ?)';
if ($stmt = mysqli_prepare($link, $sql)) {
    $hash = password_hash($password, PASSWORD_DEFAULT);
    mysqli_stmt_bind_param($stmt, 'ss', $username, $hash);
    if (mysqli_stmt_execute($stmt)) {
        $userId = mysqli_stmt_insert_id($stmt);
        mysqli_stmt_close($stmt);
        mysqli_close($link);

        $token = issue_token($userId, $username);
        send_json([
            'token' => $token,
            'user'  => ['id' => $userId, 'username' => $username],
        ], 201);
    }
    mysqli_stmt_close($stmt);
}

mysqli_close($link);
send_json(['error' => 'Could not create the account. Please try again later.'], 500);
