// game.js — controller/entry point. Wires user input to the engine (rules)
// and reflects engine results through the view (DOM). Holds no game rules itself.

import { WordleEngine, GameStatus } from "./game/engine.js";
import { GameView } from "./game/view.js";
import { Timer } from "./game/timer.js";

const STATUS_MESSAGES = {
  incomplete: "Not enough letters",
  "unknown-word": "Not in word list",
};

class GameController {
  constructor({ answers, guesses }) {
    this.gameReady = null; // [server] resolves once the game record exists
    this.gameId = null;
    this.locked = false; // blocks input during reveal animation / async save (§12)
    this.engine = new WordleEngine({ answers, guesses });
    this.view = new GameView();
    this.timer = new Timer((seconds) => this.view.setTimer(seconds));

    this.#bindInput();
    this.newGame();
  }

  newGame() {
    this.locked = false;
    this.engine.reset();
    this.view.reset();
    this.view.setScore(this.engine.potentialScore);
    this.timer.start();
    this.#startServerGame();
  }

  // [server] Logged-in players get a game record; guests just play.
  #startServerGame() {
    this.gameId = null;
    this.gameReady = null;
    if (!WordleApi.isLoggedIn()) return;
    this.gameReady = WordleApi.startGame()
      .then((r) => { this.gameId = r.game_id; })
      .catch(() => {});
  }

  // [server] Send the finished game; the server recomputes the score. Returns
  // the text to show in the summary about whether the result was saved.
  async #saveResult(won, attempts, seconds) {
    if (!WordleApi.isLoggedIn()) {
      return "Playing as a guest — sign in to save your results.";
    }
    if (!this.gameReady) return "Result not saved (no game record).";
    await this.gameReady;
    if (!this.gameId) return "Result not saved (no game record).";
    try {
      await WordleApi.completeGame(this.gameId, { won, attempts, duration_seconds: seconds });
      document.dispatchEvent(new Event("wordle:game-saved"));
      return "Result saved.";
    } catch (err) {
      return "Could not save your result: " + err.message;
    }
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

    const startNew = () => {
      if (this.locked) return; // don't reset mid-animation
      this.newGame();
    };
    document.getElementById("new-game").addEventListener("click", startNew);
    const playAgain = document.getElementById("play-again");
    if (playAgain) playAgain.addEventListener("click", startNew);
  }

  #handleKey(key) {
    if (this.locked || this.engine.isOver) return; // §12: no input while busy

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

  async #submit() {
    const result = this.engine.submit();

    if (!result.accepted) {
      const msg = STATUS_MESSAGES[result.reason];
      if (msg) {
        this.view.setStatus(msg);
        this.view.shakeRow(this.engine.row);
      }
      return;
    }

    // Lock input for the duration of the reveal animation and any save.
    this.locked = true;
    this.view.setStatus("");
    await this.view.revealGuess(result.row, result.guess, result.states);
    this.view.setScore(this.engine.potentialScore);

    if (result.status !== GameStatus.PLAYING) {
      await this.#endGame(result);
    }
    this.locked = false;
  }

  async #endGame(result) {
    this.timer.stop();
    const won = result.status === GameStatus.WON;
    const seconds = Math.floor(this.timer.elapsed());

    this.view.setStatus(won ? "You got it!" : "Out of guesses", { persist: true });
    if (won) this.view.setScore(result.score);

    this.view.showSummary({
      won,
      attempts: result.row + 1,
      target: this.engine.target,
      points: result.score,
      time: seconds,
      savedText: "Saving…",
    });

    const savedText = await this.#saveResult(won, result.row + 1, seconds);
    this.view.setSummarySaved(savedText);
  }
}

// [server] Load the word list from the backend, then start the game.
async function boot() {
  try {
    const datasets = await WordleApi.getWords();
    new GameController(datasets);
  } catch (err) {
    const status = document.getElementById("status");
    if (status) status.textContent = "Could not load the word list. Please refresh the page.";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
