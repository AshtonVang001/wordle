// engine.js — pure Wordle game logic. No DOM, no timers; fully unit-testable.

export const TileState = {
  EMPTY: "empty",
  FILLED: "filled",
  CORRECT: "correct",
  PRESENT: "present",
  ABSENT: "absent",
};

export const GameStatus = {
  PLAYING: "playing",
  WON: "won",
  LOST: "lost",
};

export const MAX_ROWS = 6;
export const WORD_LENGTH = 5;

// A first-try win is worth this; the value halves for each guess used.
const FIRST_TRY_SCORE = 1024;

// Compare a guess against the target, handling repeated letters correctly:
// exact matches are claimed first, then present-but-misplaced letters are
// matched against whatever copies of each letter remain.
export function evaluateGuess(guess, target) {
  const result = new Array(target.length).fill(TileState.ABSENT);
  const remaining = {};
  for (const ch of target) remaining[ch] = (remaining[ch] || 0) + 1;

  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === target[i]) {
      result[i] = TileState.CORRECT;
      remaining[guess[i]]--;
    }
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] === TileState.CORRECT) continue;
    const ch = guess[i];
    if (remaining[ch] > 0) {
      result[i] = TileState.PRESENT;
      remaining[ch]--;
    }
  }
  return result;
}

export class WordleEngine {
  #words;
  #wordSet;
  #random;

  constructor({
    words,
    maxRows = MAX_ROWS,
    wordLength = WORD_LENGTH,
    random = Math.random,
  } = {}) {
    if (!words || words.length === 0) {
      throw new Error("WordleEngine requires a non-empty word list");
    }
    this.#words = words;
    this.#wordSet = new Set(words.map((w) => w.toUpperCase()));
    this.#random = random;
    this.maxRows = maxRows;
    this.wordLength = wordLength;
    this.reset();
  }

  reset() {
    this.target = this.#pickTarget();
    this.row = 0;
    this.currentGuess = "";
    this.status = GameStatus.PLAYING;
  }

  #pickTarget() {
    return this.#words[
      Math.floor(this.#random() * this.#words.length)
    ].toUpperCase();
  }

  get isOver() {
    return this.status !== GameStatus.PLAYING;
  }

  get isWon() {
    return this.status === GameStatus.WON;
  }

  // Points for winning on the current row (what "win now" would be worth).
  get potentialScore() {
    return FIRST_TRY_SCORE >> this.row;
  }

  addLetter(letter) {
    if (this.isOver || this.currentGuess.length >= this.wordLength)
      return false;
    if (!/^[a-zA-Z]$/.test(letter)) return false;
    this.currentGuess += letter.toUpperCase();
    return true;
  }

  removeLetter() {
    if (this.isOver || this.currentGuess.length === 0) return false;
    this.currentGuess = this.currentGuess.slice(0, -1);
    return true;
  }

  // Attempt to submit the current guess. Returns a plain result object the
  // caller (controller) translates into view updates — never touches the DOM.
  submit() {
    if (this.isOver) return { accepted: false, reason: "over" };
    if (this.currentGuess.length < this.wordLength) {
      return { accepted: false, reason: "incomplete" };
    }
    if (!this.#wordSet.has(this.currentGuess)) {
      return { accepted: false, reason: "unknown-word" };
    }

    const guess = this.currentGuess;
    const states = evaluateGuess(guess, this.target);
    const row = this.row;

    if (guess === this.target) {
      this.status = GameStatus.WON;
    } else if (this.row === this.maxRows - 1) {
      this.status = GameStatus.LOST;
    } else {
      this.row++;
      this.currentGuess = "";
    }

    return {
      accepted: true,
      guess,
      states,
      row,
      status: this.status,
      score: this.isWon ? FIRST_TRY_SCORE >> row : 0,
    };
  }
}
