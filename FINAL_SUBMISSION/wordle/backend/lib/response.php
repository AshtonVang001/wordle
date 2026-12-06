<?php
/**
 * Small helpers shared by the JSON API endpoints: CORS headers,
 * reading a JSON request body, and sending a JSON response.
 */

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
