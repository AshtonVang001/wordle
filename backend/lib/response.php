<?php
/**
 * Small helpers shared by the JSON API endpoints: CORS headers,
 * reading a JSON request body, and sending a JSON response.
 *
 * This file is included (directly or transitively) by every endpoint, so it
 * also installs global handlers that turn any uncaught error/exception into a
 * clean JSON 500 — raw PHP errors, stack traces, SQL, and file paths must never
 * reach the client. Diagnostics are written to the server error log instead.
 */

// Never render PHP errors into the HTTP response; log them server-side.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

/** True once a response body has been emitted, so handlers don't double-send. */
$GLOBALS['__wordle_responded'] = false;

/** Emit a generic JSON 500 without leaking any internal detail. */
function fail_json_500()
{
    if (!empty($GLOBALS['__wordle_responded'])) {
        return;
    }
    $GLOBALS['__wordle_responded'] = true;
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['error' => 'An unexpected server error occurred.']);
}

// Any uncaught exception (incl. mysqli_sql_exception) -> logged + JSON 500.
set_exception_handler(function ($e) {
    error_log('[wordle] Uncaught ' . get_class($e) . ': ' . $e->getMessage()
        . ' in ' . $e->getFile() . ':' . $e->getLine());
    fail_json_500();
});

// Catch fatal errors (parse/compile/E_ERROR) that bypass the exception handler.
register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err['type'],
            array(E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR), true)) {
        error_log('[wordle] Fatal: ' . $err['message']
            . ' in ' . $err['file'] . ':' . $err['line']);
        fail_json_500();
    }
});

/** Emit CORS + JSON headers. Call once at the top of each endpoint. */
function api_headers()
{
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');

    // Browsers send a preflight OPTIONS request before a cross-origin POST.
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/** Send $data as JSON with the given HTTP status and stop. */
function send_json($data, $status = 200)
{
    $GLOBALS['__wordle_responded'] = true;
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

/** Reject anything but the expected HTTP method. */
function require_method($method)
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        send_json(['error' => 'Method not allowed.'], 405);
    }
}

/** Decode the JSON request body into an associative array (empty if none). */
function read_json_body()
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}
