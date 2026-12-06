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
    this.engine = new WordleEngine({ answers, guesses });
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

  // [server] Send the finished game; the server recomputes the score.
  async #saveResult(won, attempts, seconds) {
    if (!this.gameReady) return;
    await this.gameReady;
    if (!this.gameId) return;
    try {
      await WordleApi.completeGame(this.gameId, { won, attempts, duration_seconds: seconds });
      this.view.setStatus((won ? "You got it! " : "Out of guesses. ") + "Result saved.");
      document.dispatchEvent(new Event("wordle:game-saved"));
    } catch (err) {
      this.view.setStatus("Could not save your result: " + err.message);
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

    this.#saveResult(won, result.row + 1, Math.floor(this.timer.elapsed()));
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
