<?php
/**
 * GET /backend/words.php  (public)
 * Returns { "words": ["about", ...] }: the validated five-letter dataset.
 * Entries are lowercased, de-duplicated, and anything that is not exactly
 * five letters a-z is dropped. Fails with a JSON error if the list is missing.
 */
require_once __DIR__ . '/lib/response.php';

api_headers();
require_method('GET');

$file  = __DIR__ . '/data/words.txt';
$lines = is_readable($file) ? file($file, FILE_IGNORE_NEW_LINES) : false;
if ($lines === false) {
    send_json(['error' => 'The word list is unavailable.'], 500);
}

$words = array();
foreach ($lines as $line) {
    $w = strtolower(trim($line));
    if (preg_match('/^[a-z]{5}$/', $w)) {
        $words[$w] = true; // keys de-duplicate
    }
}
if (count($words) === 0) {
    send_json(['error' => 'The word list is empty or malformed.'], 500);
}

send_json(['words' => array_keys($words)]);
