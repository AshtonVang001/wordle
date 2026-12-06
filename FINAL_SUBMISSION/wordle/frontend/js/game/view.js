// view.js — all DOM rendering for the game. Knows nothing about game rules;
// it is driven entirely by the controller.

import { TileState } from "./engine.js";

// Priority a key keeps once colored: correct > present > absent > unused.
const KEY_RANK = {
  unused: 0,
  [TileState.ABSENT]: 1,
  [TileState.PRESENT]: 2,
  [TileState.CORRECT]: 3,
};

export class GameView {
  constructor(root = document) {
    this.board = root.getElementById("board");
    this.rows = Array.from(this.board.querySelectorAll(".row"));

    this.keyboard = root.getElementById("keyboard");
    this.keys = new Map();
    for (const key of this.keyboard.querySelectorAll(".key[data-key]")) {
      this.keys.set(key.dataset.key.toLowerCase(), key);
    }

    this.timerEl = root.getElementById("timer");
    this.scoreEl = root.getElementById("score");
    this.statusEl = root.getElementById("status");

    this.summary = {
      root: root.getElementById("summary"),
      result: root.getElementById("summary-result"),
      target: root.getElementById("summary-target"),
      points: root.getElementById("summary-points"),
      time: root.getElementById("summary-time"),
    };
  }

  reset() {
    for (const tile of this.board.querySelectorAll(".tile")) {
      tile.textContent = "";
      tile.dataset.state = TileState.EMPTY;
    }
    for (const key of this.keys.values()) {
      // Enter/Backspace have no state and should stay uncolored.
      if (key.dataset.state !== undefined) key.dataset.state = "unused";
    }
    this.summary.root.hidden = true;
    this.setStatus("");
  }

  #tile(row, col) {
    return this.rows[row].children[col];
  }

  setLetter(row, col, letter) {
    const tile = this.#tile(row, col);
    tile.textContent = letter;
    tile.dataset.state = TileState.FILLED;
  }

  clearLetter(row, col) {
    const tile = this.#tile(row, col);
    tile.textContent = "";
    tile.dataset.state = TileState.EMPTY;
  }

  revealGuess(row, guess, states) {
    for (let i = 0; i < states.length; i++) {
      const tile = this.#tile(row, i);
      tile.textContent = guess[i];
      tile.dataset.state = states[i];
      this.#markKey(guess[i], states[i]);
    }
  }

  #markKey(letter, state) {
    const key = this.keys.get(letter.toLowerCase());
    if (!key || key.dataset.state === undefined) return;
    const current = key.dataset.state || "unused";
    if ((KEY_RANK[state] ?? 0) > (KEY_RANK[current] ?? 0)) {
      key.dataset.state = state;
    }
  }

  setStatus(message) {
    this.statusEl.textContent = message;
  }

  setScore(value) {
    this.scoreEl.textContent = value;
  }

  setTimer(seconds) {
    this.timerEl.textContent = seconds;
  }

  showSummary({ won, attempts, target, points, time }) {
    this.summary.result.textContent = won
      ? `Solved in ${attempts} ${attempts === 1 ? "guess" : "guesses"}.`
      : "Better luck next time.";
    this.summary.target.textContent = target;
    this.summary.points.textContent = points;
    this.summary.time.textContent = time;
    this.summary.root.hidden = false;
  }
}
