// game.js — controller/entry point. Wires user input to the engine (rules)
// and reflects engine results through the view (DOM). Holds no game rules itself.

import { WORDS } from "./game/words.js";
import { WordleEngine, GameStatus } from "./game/engine.js";
import { GameView } from "./game/view.js";
import { Timer } from "./game/timer.js";

const STATUS_MESSAGES = {
  incomplete: "Not enough letters",
  "unknown-word": "Not in word list",
};

class GameController {
  constructor() {
    this.engine = new WordleEngine({ words: WORDS });
    this.view = new GameView();
    this.timer = new Timer((seconds) => this.view.setTimer(seconds));

    this.#bindInput();
    this.newGame();
  }

  newGame() {
    this.engine.reset();
    this.view.reset();
    this.view.setScore(this.engine.potentialScore);
    this.timer.start();
  }

  #bindInput() {
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.#handleKey(e.key);
    });

    this.view.keyboard.addEventListener("click", (e) => {
      const btn = e.target.closest(".key");
      if (btn) this.#handleKey(btn.dataset.key);
    });

    document
      .getElementById("new-game")
      .addEventListener("click", () => this.newGame());
  }

  #handleKey(key) {
    if (this.engine.isOver) return;

    if (key === "Enter") {
      this.#submit();
    } else if (key === "Backspace" || key === "Delete") {
      if (this.engine.removeLetter()) {
        this.view.clearLetter(this.engine.row, this.engine.currentGuess.length);
      }
    } else if (/^[a-zA-Z]$/.test(key)) {
      const col = this.engine.currentGuess.length;
      if (this.engine.addLetter(key)) {
        this.view.setLetter(this.engine.row, col, key.toUpperCase());
      }
    }
  }

  #submit() {
    const result = this.engine.submit();

    if (!result.accepted) {
      this.view.setStatus(STATUS_MESSAGES[result.reason] ?? "");
      return;
    }

    this.view.revealGuess(result.row, result.guess, result.states);
    this.view.setStatus("");
    this.view.setScore(this.engine.potentialScore);

    if (result.status !== GameStatus.PLAYING) this.#endGame(result);
  }

  #endGame(result) {
    this.timer.stop();
    const won = result.status === GameStatus.WON;

    this.view.setStatus(won ? "You got it!" : "Out of guesses");
    if (won) this.view.setScore(result.score);

    this.view.showSummary({
      won,
      attempts: result.row + 1,
      target: this.engine.target,
      points: result.score,
      time: this.timer.elapsed(),
    });
  }
}

// Modules are deferred, so the DOM is parsed — but guard just in case.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => new GameController());
} else {
  new GameController();
}
