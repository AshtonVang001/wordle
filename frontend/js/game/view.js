// view.js — all DOM rendering for the game. Knows nothing about game rules;
// it is driven entirely by the controller. Also owns the reveal/pop/shake
// animations and the accessibility cues (ARIA labels + a live announcer) so
// that letter state is never conveyed by colour alone.

import { TileState } from "./engine.js";

// Priority a key keeps once colored: correct > present > absent > unused.
const KEY_RANK = {
  unused: 0,
  [TileState.ABSENT]: 1,
  [TileState.PRESENT]: 2,
  [TileState.CORRECT]: 3,
};

// Human-readable, non-colour descriptions for screen readers / ARIA labels.
const STATE_LABEL = {
  [TileState.CORRECT]: "correct",
  [TileState.PRESENT]: "present, wrong spot",
  [TileState.ABSENT]: "not in word",
};

const prefersReducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    this.announcer = root.getElementById("board-announcer");
    this._statusTimer = null;

    this.summary = {
      root: root.getElementById("summary"),
      result: root.getElementById("summary-result"),
      target: root.getElementById("summary-target"),
      points: root.getElementById("summary-points"),
      time: root.getElementById("summary-time"),
      saved: root.getElementById("summary-saved"),
    };
  }

  reset() {
    for (const tile of this.board.querySelectorAll(".tile")) {
      tile.textContent = "";
      tile.dataset.state = TileState.EMPTY;
      tile.classList.remove("pop", "flip");
      tile.removeAttribute("aria-label");
    }
    for (const row of this.rows) row.classList.remove("shake");
    for (const key of this.keys.values()) {
      // Enter/Backspace have no state and should stay uncolored.
      if (key.dataset.state !== undefined) {
        key.dataset.state = "unused";
        this.#setKeyLabel(key);
      }
    }
    this.summary.root.hidden = true;
    if (this.announcer) this.announcer.textContent = "";
    this.setStatus("");
  }

  #tile(row, col) {
    return this.rows[row].children[col];
  }

  setLetter(row, col, letter) {
    const tile = this.#tile(row, col);
    tile.textContent = letter;
    tile.dataset.state = TileState.FILLED;
    // Brief "pop" so letter entry has tactile feedback.
    tile.classList.remove("pop");
    void tile.offsetWidth; // restart the animation
    tile.classList.add("pop");
  }

  clearLetter(row, col) {
    const tile = this.#tile(row, col);
    tile.textContent = "";
    tile.dataset.state = TileState.EMPTY;
    tile.classList.remove("pop");
  }

  // Reveal a submitted guess with a staggered flip, applying each tile's colour
  // at the midpoint of its flip. Returns a Promise that resolves once the whole
  // row has finished animating, so the controller can keep input locked until
  // the animation is done (spec §12).
  revealGuess(row, guess, states) {
    const reduce = prefersReducedMotion();
    const step = reduce ? 0 : 180; // delay between successive tiles (ms)
    const flip = reduce ? 0 : 320; // single-tile flip duration (ms)

    return new Promise((resolve) => {
      states.forEach((state, i) => {
        const tile = this.#tile(row, i);
        const applyColour = () => {
          tile.textContent = guess[i];
          tile.dataset.state = state;
          tile.setAttribute("aria-label", `${guess[i]}, ${STATE_LABEL[state]}`);
          this.#markKey(guess[i], state);
        };
        if (reduce) {
          applyColour();
          return;
        }
        setTimeout(() => {
          tile.classList.add("flip");
          setTimeout(applyColour, flip / 2);
          setTimeout(() => tile.classList.remove("flip"), flip);
        }, i * step);
      });

      const total = reduce ? 0 : (states.length - 1) * step + flip;
      setTimeout(() => {
        this.#announce(row, guess, states);
        resolve();
      }, total);
    });
  }

  // Briefly shake a row to signal an invalid submission.
  shakeRow(row) {
    const r = this.rows[row];
    if (!r || prefersReducedMotion()) return;
    r.classList.remove("shake");
    void r.offsetWidth;
    r.classList.add("shake");
    setTimeout(() => r.classList.remove("shake"), 450);
  }

  #markKey(letter, state) {
    const key = this.keys.get(letter.toLowerCase());
    if (!key || key.dataset.state === undefined) return;
    const current = key.dataset.state || "unused";
    if ((KEY_RANK[state] ?? 0) > (KEY_RANK[current] ?? 0)) {
      key.dataset.state = state;
      this.#setKeyLabel(key);
    }
  }

  // Keep each key's accessible name in sync with its state (non-colour cue).
  #setKeyLabel(key) {
    const letter = (key.dataset.key || "").toUpperCase();
    const state = key.dataset.state;
    if (state && state !== "unused" && STATE_LABEL[state]) {
      key.setAttribute("aria-label", `${letter}, ${STATE_LABEL[state]}`);
    } else {
      key.setAttribute("aria-label", letter);
    }
  }

  #announce(row, guess, states) {
    if (!this.announcer) return;
    const parts = guess
      .split("")
      .map((ch, i) => `${ch} ${STATE_LABEL[states[i]]}`);
    this.announcer.textContent = `Row ${row + 1}: ${parts.join(", ")}.`;
  }

  // Transient status/toast message. Persistent messages (win/loss) stay until
  // the next reset; others auto-clear so they read like a notification.
  setStatus(message, { persist = false } = {}) {
    clearTimeout(this._statusTimer);
    this.statusEl.textContent = message;
    this.statusEl.classList.toggle("status-visible", !!message);
    if (message && !persist) {
      this._statusTimer = setTimeout(() => {
        this.statusEl.textContent = "";
        this.statusEl.classList.remove("status-visible");
      }, 1500);
    }
  }

  setScore(value) {
    this.scoreEl.textContent = value;
  }

  setTimer(seconds) {
    this.timerEl.textContent = seconds;
  }

  showSummary({ won, attempts, target, points, time, savedText }) {
    this.summary.result.textContent = won
      ? `Solved in ${attempts} ${attempts === 1 ? "guess" : "guesses"}.`
      : "Better luck next time.";
    this.summary.target.textContent = target;
    this.summary.points.textContent = points;
    this.summary.time.textContent = time;
    if (this.summary.saved) this.summary.saved.textContent = savedText || "";
    this.summary.root.hidden = false;
  }

  setSummarySaved(text) {
    if (this.summary.saved) this.summary.saved.textContent = text;
  }
}
