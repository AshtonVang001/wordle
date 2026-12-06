<?php
/**
 * Opens the MySQL connection used by every endpoint.
 * Exposes $link (a mysqli connection) just like the course examples.
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/response.php';

// Make mysqli raise exceptions on error (explicit + portable across PHP
// versions) so failures are caught by the global handler as clean JSON 500s
// instead of leaking warnings or partial output.
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

/* Attempt to connect to the MySQL database. A failure here throws and is turned
   into a clean JSON 500 by the handler in lib/response.php. */
try {
    $link = mysqli_connect(DB_SERVER, DB_USERNAME, DB_PASSWORD, DB_NAME);
} catch (mysqli_sql_exception $e) {
    error_log('[wordle] DB connect failed: ' . $e->getMessage());
    send_json(['error' => 'Could not connect to the database.'], 503);
}

mysqli_set_charset($link, 'utf8mb4');
