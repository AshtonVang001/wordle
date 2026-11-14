<?php
/**
 * Opens the MySQL connection used by every endpoint.
 * Exposes $link (a mysqli connection) just like the course examples.
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/response.php';

/* Attempt to connect to the MySQL database. */
$link = mysqli_connect(DB_SERVER, DB_USERNAME, DB_PASSWORD, DB_NAME);

// Check connection. Fail as JSON so the frontend can handle it uniformly.
if ($link === false) {
    send_json(['error' => 'Could not connect to the database.'], 500);
}

mysqli_set_charset($link, 'utf8mb4');
