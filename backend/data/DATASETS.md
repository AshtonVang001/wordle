# Word datasets

The game uses **two** five-letter word lists, served by `backend/words.php` and
loaded asynchronously by the browser (never embedded in the JavaScript source).

| File | Role | Count | Source |
|---|---|---|---|
| `answers.txt` | **Answer pool** — target words the game can choose | 503 | Project's existing curated list |
| `guesses.txt` | **Accepted-guess dictionary** — every word a player may submit | 15,921 | dwyl/english-words (filtered) ∪ answers |

**Invariant:** every answer is also an accepted guess (`answers ⊆ guesses`). This is
enforced when the lists are built *and* again at runtime in `words.php`.

## Source and license (guess dictionary)

- **Dataset:** `words_alpha.txt` from **dwyl/english-words**
  (https://github.com/dwyl/english-words).
- **License:** **The Unlicense** — released into the public domain
  ("Anyone is free to copy, modify, publish, use, compile, sell, or distribute
  this software … for any purpose"). No attribution is legally required; it is
  cited here for academic integrity. This satisfies the spec's requirement to use
  a legally reusable dataset and to document its source/license. No proprietary
  (e.g. NYT Wordle) list was copied.
- The 503-word **answer pool** is the team's existing curated list, retained as-is.

## Import / regeneration procedure

The lists are committed to the repo, so no network access is needed to run the
app. To regenerate `guesses.txt` from the upstream source:

```sh
# 1. Download the public-domain source (~4 MB, 370k words)
curl -fsSL -o /tmp/words_alpha.txt \
  https://raw.githubusercontent.com/dwyl/english-words/master/words_alpha.txt

# 2. Normalize: lowercase, strip CR/whitespace, keep exactly-5-letter a-z words,
#    de-duplicate, then union in the answer pool so answers ⊆ guesses.
cd backend/data
grep -E '^[a-z]+$' /tmp/words_alpha.txt | tr -d '\r' \
  | awk 'length==5' | sort -u > /tmp/guesses_raw.txt
cat /tmp/guesses_raw.txt answers.txt | sort -u > guesses.txt

# 3. Sanity checks (both must print 0)
grep -cvE '^[a-z]{5}$' guesses.txt          # malformed entries
comm -23 answers.txt guesses.txt | wc -l    # answers missing from guesses
```

`answers.txt` is edited by hand (one lowercase five-letter word per line). The
server (`words.php`) independently lowercases, trims, de-duplicates, and drops any
entry that is not exactly five letters a-z, so minor file imperfections are
tolerated at load time.
