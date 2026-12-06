<?php
/**
 * GET /backend/words.php  (public)
 * Returns { "answers": [...], "guesses": [...] }:
 *   - answers: the curated target-word pool (data/answers.txt)
 *   - guesses: the accepted-guess dictionary (data/guesses.txt)
 * Every entry is lowercased, trimmed, de-duplicated, and must be exactly five
 * letters a-z; anything else is dropped. The answer pool is unioned into the
 * guess dictionary so that every answer is always an accepted guess.
 * Fails with a JSON error if either list is missing or empty.
 */
require_once __DIR__ . '/lib/response.php';

api_headers();
require_method('GET');

/** Load, validate, and de-duplicate a one-word-per-line file. Returns an
 *  array of five-letter words, or null if the file cannot be read. */
function load_word_file($file)
{
    $lines = is_readable($file) ? file($file, FILE_IGNORE_NEW_LINES) : false;
    if ($lines === false) {
        return null;
    }
    $set = array();
    foreach ($lines as $line) {
        $w = strtolower(trim($line));
        if (preg_match('/^[a-z]{5}$/', $w)) {
            $set[$w] = true; // keys de-duplicate
        }
    }
    return array_keys($set);
}

$answers = load_word_file(__DIR__ . '/data/answers.txt');
$guesses = load_word_file(__DIR__ . '/data/guesses.txt');

if ($answers === null || $guesses === null) {
    send_json(['error' => 'The word list is unavailable.'], 500);
}
if (count($answers) === 0 || count($guesses) === 0) {
    send_json(['error' => 'The word list is empty or malformed.'], 500);
}

// Guarantee answers ⊆ guesses regardless of file contents.
$guessSet = array();
foreach ($guesses as $g) {
    $guessSet[$g] = true;
}
foreach ($answers as $a) {
    $guessSet[$a] = true;
}

send_json([
    'answers' => $answers,
    'guesses' => array_keys($guessSet),
]);
