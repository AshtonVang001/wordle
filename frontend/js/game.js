// game.js — Wordle game logic: board state, guess handling, keyboard input, scoring.
// Runs fully client-side against the markup in pages/play.html.

// ── Word list ──────────────────────────────────────────
// Used both as the pool of possible answers and the set of accepted guesses.
const WORDS = [
  "about",
  "above",
  "abuse",
  "actor",
  "acute",
  "admit",
  "adopt",
  "adult",
  "after",
  "again",
  "agent",
  "agree",
  "ahead",
  "alarm",
  "album",
  "alert",
  "alike",
  "alive",
  "allow",
  "alone",
  "along",
  "alter",
  "angel",
  "anger",
  "angle",
  "angry",
  "apart",
  "apple",
  "apply",
  "arena",
  "argue",
  "arise",
  "array",
  "aside",
  "asset",
  "audio",
  "audit",
  "avoid",
  "award",
  "aware",
  "badly",
  "baker",
  "bases",
  "basic",
  "beach",
  "began",
  "begin",
  "being",
  "below",
  "bench",
  "billy",
  "birth",
  "black",
  "blame",
  "blank",
  "blind",
  "block",
  "blood",
  "board",
  "boost",
  "booth",
  "bound",
  "brain",
  "brand",
  "brave",
  "bread",
  "break",
  "breed",
  "brief",
  "bring",
  "broad",
  "broke",
  "brown",
  "build",
  "built",
  "buyer",
  "cable",
  "calif",
  "carry",
  "catch",
  "cause",
  "chain",
  "chair",
  "chaos",
  "charm",
  "chart",
  "chase",
  "cheap",
  "check",
  "chest",
  "chief",
  "child",
  "china",
  "chose",
  "civil",
  "claim",
  "class",
  "clean",
  "clear",
  "click",
  "climb",
  "clock",
  "close",
  "cloud",
  "coach",
  "coast",
  "could",
  "count",
  "court",
  "cover",
  "craft",
  "crash",
  "crazy",
  "cream",
  "crime",
  "cross",
  "crowd",
  "crown",
  "crude",
  "curve",
  "cycle",
  "daily",
  "dance",
  "dated",
  "dealt",
  "death",
  "debut",
  "delay",
  "depth",
  "doing",
  "doubt",
  "dozen",
  "draft",
  "drama",
  "drank",
  "drawn",
  "dream",
  "dress",
  "dried",
  "drill",
  "drink",
  "drive",
  "drove",
  "dying",
  "eager",
  "early",
  "earth",
  "eight",
  "elite",
  "empty",
  "enemy",
  "enjoy",
  "enter",
  "entry",
  "equal",
  "error",
  "event",
  "every",
  "exact",
  "exist",
  "extra",
  "faith",
  "false",
  "fault",
  "favor",
  "feast",
  "fence",
  "fever",
  "fiber",
  "field",
  "fifth",
  "fifty",
  "fight",
  "final",
  "first",
  "fixed",
  "flash",
  "fleet",
  "floor",
  "fluid",
  "focus",
  "force",
  "forth",
  "forty",
  "forum",
  "found",
  "frame",
  "frank",
  "fraud",
  "fresh",
  "front",
  "fruit",
  "fully",
  "funny",
  "ghost",
  "giant",
  "given",
  "glass",
  "globe",
  "going",
  "grace",
  "grade",
  "grand",
  "grant",
  "grass",
  "great",
  "green",
  "gross",
  "group",
  "grown",
  "guard",
  "guess",
  "guest",
  "guide",
  "happy",
  "harsh",
  "heart",
  "heavy",
  "hence",
  "horse",
  "hotel",
  "house",
  "human",
  "ideal",
  "image",
  "index",
  "inner",
  "input",
  "issue",
  "joint",
  "judge",
  "known",
  "label",
  "large",
  "laser",
  "later",
  "laugh",
  "layer",
  "learn",
  "lease",
  "least",
  "leave",
  "legal",
  "level",
  "light",
  "limit",
  "links",
  "lives",
  "local",
  "logic",
  "loose",
  "lower",
  "lucky",
  "lunch",
  "lying",
  "magic",
  "major",
  "maker",
  "march",
  "match",
  "maybe",
  "mayor",
  "meant",
  "medal",
  "media",
  "metal",
  "might",
  "minor",
  "minus",
  "mixed",
  "model",
  "money",
  "month",
  "moral",
  "motor",
  "mount",
  "mouse",
  "mouth",
  "movie",
  "music",
  "needs",
  "never",
  "newly",
  "night",
  "noise",
  "north",
  "noted",
  "novel",
  "nurse",
  "occur",
  "ocean",
  "offer",
  "often",
  "order",
  "other",
  "ought",
  "paint",
  "panel",
  "paper",
  "party",
  "peace",
  "phase",
  "phone",
  "photo",
  "piece",
  "pilot",
  "pitch",
  "place",
  "plain",
  "plane",
  "plant",
  "plate",
  "point",
  "pound",
  "power",
  "press",
  "price",
  "pride",
  "prime",
  "print",
  "prior",
  "prize",
  "proof",
  "proud",
  "prove",
  "queen",
  "quick",
  "quiet",
  "quite",
  "radio",
  "raise",
  "range",
  "rapid",
  "ratio",
  "reach",
  "ready",
  "refer",
  "right",
  "rival",
  "river",
  "robot",
  "rough",
  "round",
  "route",
  "royal",
  "rural",
  "scale",
  "scene",
  "scope",
  "score",
  "sense",
  "serve",
  "seven",
  "shall",
  "shape",
  "share",
  "sharp",
  "sheet",
  "shelf",
  "shell",
  "shift",
  "shirt",
  "shock",
  "shoot",
  "short",
  "shown",
  "sight",
  "since",
  "sixth",
  "sixty",
  "sized",
  "skill",
  "sleep",
  "slide",
  "small",
  "smart",
  "smile",
  "smoke",
  "solid",
  "solve",
  "sorry",
  "sound",
  "south",
  "space",
  "spare",
  "speak",
  "speed",
  "spend",
  "spent",
  "split",
  "spoke",
  "sport",
  "staff",
  "stage",
  "stake",
  "stand",
  "start",
  "state",
  "steam",
  "steel",
  "stick",
  "still",
  "stock",
  "stone",
  "stood",
  "store",
  "storm",
  "story",
  "strip",
  "stuck",
  "study",
  "stuff",
  "style",
  "sugar",
  "suite",
  "super",
  "sweet",
  "table",
  "taken",
  "taste",
  "taxes",
  "teach",
  "teeth",
  "terry",
  "texas",
  "thank",
  "theft",
  "their",
  "theme",
  "there",
  "these",
  "thick",
  "thing",
  "think",
  "third",
  "those",
  "three",
  "threw",
  "throw",
  "tight",
  "times",
  "tired",
  "title",
  "today",
  "topic",
  "total",
  "touch",
  "tough",
  "tower",
  "track",
  "trade",
  "train",
  "treat",
  "trend",
  "trial",
  "tried",
  "tries",
  "truck",
  "truly",
  "trust",
  "truth",
  "twice",
  "under",
  "undue",
  "union",
  "unity",
  "until",
  "upper",
  "upset",
  "urban",
  "usage",
  "usual",
  "valid",
  "value",
  "video",
  "virus",
  "visit",
  "vital",
  "voice",
  "waste",
  "watch",
  "water",
  "wheel",
  "where",
  "which",
  "while",
  "white",
  "whole",
  "whose",
  "woman",
  "women",
  "world",
  "worry",
  "worse",
  "worst",
  "worth",
  "would",
  "wound",
  "write",
  "wrong",
  "wrote",
  "young",
  "youth",
];

const WORD_SET = new Set(WORDS);

const ROWS = 6;
const COLS = 5;

// ── Game state ─────────────────────────────────────────
const game = {
  target: "",
  row: 0,
  col: 0,
  over: false,
  guess: "",
  startTime: 0,
  timerId: null,
};

// ── DOM references (filled in on init) ─────────────────
const dom = {};

function init() {
  dom.board = document.getElementById("board");
  dom.rows = Array.from(dom.board.querySelectorAll(".row"));
  dom.keyboard = document.getElementById("keyboard");
  dom.keys = Array.from(dom.keyboard.querySelectorAll(".key"));
  dom.timer = document.getElementById("timer");
  dom.score = document.getElementById("score");
  dom.status = document.getElementById("status");
  dom.newGame = document.getElementById("new-game");
  dom.summary = document.getElementById("summary");
  dom.summaryResult = document.getElementById("summary-result");
  dom.summaryTarget = document.getElementById("summary-target");
  dom.summaryPoints = document.getElementById("summary-points");
  dom.summaryTime = document.getElementById("summary-time");

  // Physical keyboard.
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    handleKey(e.key);
  });

  // On-screen keyboard.
  dom.keyboard.addEventListener("click", (e) => {
    const btn = e.target.closest(".key");
    if (btn) handleKey(btn.dataset.key);
  });

  dom.newGame.addEventListener("click", newGame);

  newGame();
}

// ── New game ───────────────────────────────────────────
function newGame() {
  game.target = WORDS[Math.floor(Math.random() * WORDS.length)].toUpperCase();
  game.row = 0;
  game.col = 0;
  game.over = false;
  game.guess = "";

  // Reset board.
  for (const tile of dom.board.querySelectorAll(".tile")) {
    tile.textContent = "";
    tile.dataset.state = "empty";
  }

  // Reset keyboard.
  for (const key of dom.keys) {
    if (key.dataset.state !== undefined && !key.classList.contains("wide")) {
      key.dataset.state = "unused";
    }
  }

  dom.summary.hidden = true;
  setStatus("");
  updateScore();
  startTimer();
}

// ── Input handling ─────────────────────────────────────
function handleKey(key) {
  if (game.over) return;

  if (key === "Enter") {
    submitGuess();
  } else if (key === "Backspace" || key === "Delete") {
    removeLetter();
  } else if (/^[a-zA-Z]$/.test(key)) {
    addLetter(key.toUpperCase());
  }
}

function addLetter(letter) {
  if (game.col >= COLS) return;
  const tile = dom.rows[game.row].children[game.col];
  tile.textContent = letter;
  tile.dataset.state = "filled";
  game.guess += letter;
  game.col++;
}

function removeLetter() {
  if (game.col <= 0) return;
  game.col--;
  const tile = dom.rows[game.row].children[game.col];
  tile.textContent = "";
  tile.dataset.state = "empty";
  game.guess = game.guess.slice(0, -1);
}

// ── Guess submission ───────────────────────────────────
function submitGuess() {
  if (game.guess.length < COLS) {
    setStatus("Not enough letters");
    return;
  }
  if (!WORD_SET.has(game.guess.toLowerCase())) {
    setStatus("Not in word list");
    return;
  }

  const states = evaluate(game.guess, game.target);
  const rowTiles = dom.rows[game.row].children;

  for (let i = 0; i < COLS; i++) {
    rowTiles[i].dataset.state = states[i];
    updateKey(game.guess[i], states[i]);
  }

  const won = game.guess === game.target;
  const lost = !won && game.row === ROWS - 1;

  if (won) {
    endGame(true);
    return;
  }
  if (lost) {
    endGame(false);
    return;
  }

  // Advance to next row.
  game.row++;
  game.col = 0;
  game.guess = "";
  setStatus("");
  updateScore();
}

// Two-pass evaluation so repeated letters are colored correctly.
function evaluate(guess, target) {
  const result = new Array(COLS).fill("absent");
  const counts = {};
  for (const ch of target) counts[ch] = (counts[ch] || 0) + 1;

  // First pass: exact matches.
  for (let i = 0; i < COLS; i++) {
    if (guess[i] === target[i]) {
      result[i] = "correct";
      counts[guess[i]]--;
    }
  }
  // Second pass: present-but-misplaced, limited by remaining counts.
  for (let i = 0; i < COLS; i++) {
    if (result[i] === "correct") continue;
    const ch = guess[i];
    if (counts[ch] > 0) {
      result[i] = "present";
      counts[ch]--;
    }
  }
  return result;
}

// Keyboard key keeps its best-known state: correct > present > absent.
function updateKey(letter, state) {
  const key = dom.keys.find((k) => k.dataset.key === letter.toLowerCase());
  if (!key) return;

  const rank = { unused: 0, absent: 1, present: 2, correct: 3 };
  const current = key.dataset.state || "unused";
  if (rank[state] > rank[current]) {
    key.dataset.state = state;
  }
}

// ── Scoring ────────────────────────────────────────────
// First-try win is worth 1024; the value halves for each guess used.
function scoreForRow(row) {
  return 1024 >> row;
}

function updateScore() {
  dom.score.textContent = scoreForRow(game.row);
}

// ── Timer ──────────────────────────────────────────────
function startTimer() {
  stopTimer();
  game.startTime = Date.now();
  dom.timer.textContent = "0";
  game.timerId = setInterval(() => {
    dom.timer.textContent = elapsedSeconds();
  }, 1000);
}

function stopTimer() {
  if (game.timerId !== null) {
    clearInterval(game.timerId);
    game.timerId = null;
  }
}

function elapsedSeconds() {
  return Math.floor((Date.now() - game.startTime) / 1000);
}

// ── End of game ────────────────────────────────────────
function endGame(won) {
  game.over = true;
  stopTimer();

  const points = won ? scoreForRow(game.row) : 0;
  const time = elapsedSeconds();

  setStatus(won ? "You got it!" : "Out of guesses");

  dom.summaryResult.textContent = won
    ? `Solved in ${game.row + 1} ${game.row === 0 ? "guess" : "guesses"}.`
    : "Better luck next time.";
  dom.summaryTarget.textContent = game.target;
  dom.summaryPoints.textContent = points;
  dom.summaryTime.textContent = time;
  dom.summary.hidden = false;

  if (won) dom.score.textContent = points;
}

// ── Helpers ────────────────────────────────────────────
function setStatus(message) {
  dom.status.textContent = message;
}

// `defer` guarantees the DOM is parsed, but guard just in case.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
