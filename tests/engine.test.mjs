// Focused regression tests for the pure Wordle game logic (frontend/js/game/engine.js).
// No test framework — run with:  node tests/engine.test.mjs
import assert from "node:assert/strict";
import {
  evaluateGuess,
  WordleEngine,
  GameStatus,
} from "../frontend/js/game/engine.js";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("ok -", name);
}

// --- evaluateGuess: letter colouring -------------------------------------

test("all letters correct", () => {
  assert.deepEqual(evaluateGuess("ABIDE", "ABIDE"), [
    "correct", "correct", "correct", "correct", "correct",
  ]);
});

test("all letters absent", () => {
  assert.deepEqual(evaluateGuess("TOILS", "CRANE"), [
    "absent", "absent", "absent", "absent", "absent",
  ]);
});

test("mix of correct, present and absent", () => {
  // CRANE vs REACT: R present, E present, A correct, C present, T absent
  assert.deepEqual(evaluateGuess("REACT", "CRANE"), [
    "present", "present", "correct", "present", "absent",
  ]);
});

test("duplicate guess letters never over-credit (ABIDE vs SPEED)", () => {
  // Target has a single E: first E is misplaced, second E is absent; D is present.
  assert.deepEqual(evaluateGuess("SPEED", "ABIDE"), [
    "absent", "absent", "present", "absent", "present",
  ]);
});

test("exact match is claimed before misplaced copy (ALLOY vs LLAMA)", () => {
  // Target ALLOY has two L's. Guess LLAMA: pos1 L is exact (correct);
  // pos0 L is a misplaced copy (present); the third... only two L's exist.
  assert.deepEqual(evaluateGuess("LLAMA", "ALLOY"), [
    "present", "correct", "present", "absent", "absent",
  ]);
});

// --- WordleEngine: game flow ---------------------------------------------

const WORDS = ["ABIDE", "CRANE", "TOILS", "REACT", "SPEED", "ALLOY"];
const fixedTarget = () => new WordleEngine({ words: WORDS, random: () => 0 }); // target = ABIDE

test("win on first guess scores 1024 and sets status WON", () => {
  const e = fixedTarget();
  "ABIDE".split("").forEach((c) => e.addLetter(c));
  const r = e.submit();
  assert.equal(r.accepted, true);
  assert.equal(r.status, GameStatus.WON);
  assert.equal(r.row, 0);
  assert.equal(r.score, 1024);
  assert.equal(e.isOver, true);
});

test("win on third guess scores 256", () => {
  const e = fixedTarget();
  const guess = (w) => { w.split("").forEach((c) => e.addLetter(c)); return e.submit(); };
  guess("CRANE");
  guess("TOILS");
  const r = guess("ABIDE");
  assert.equal(r.status, GameStatus.WON);
  assert.equal(r.row, 2);
  assert.equal(r.score, 256); // 1024 >> 2
});

test("incomplete guess is rejected without using a row", () => {
  const e = fixedTarget();
  "ABI".split("").forEach((c) => e.addLetter(c));
  const r = e.submit();
  assert.equal(r.accepted, false);
  assert.equal(r.reason, "incomplete");
  assert.equal(e.row, 0);
});

test("word not in list is rejected", () => {
  const e = fixedTarget();
  "ZZZZZ".split("").forEach((c) => e.addLetter(c));
  const r = e.submit();
  assert.equal(r.accepted, false);
  assert.equal(r.reason, "unknown-word");
});

// --- separate answer pool vs accepted-guess dictionary -------------------

test("a guess in the dictionary but NOT the answer pool is accepted", () => {
  // answers: only ABIDE can be the target; guesses: a larger dictionary.
  const e = new WordleEngine({
    answers: ["ABIDE"],
    guesses: ["ABIDE", "CRANE", "SLATE", "STARE"],
    random: () => 0,
  });
  assert.equal(e.target, "ABIDE");
  "CRANE".split("").forEach((c) => e.addLetter(c)); // not an answer, but valid guess
  const r = e.submit();
  assert.equal(r.accepted, true, "valid non-answer guess must be accepted");
  assert.equal(r.row, 0); // consumed a row because it was accepted
});

test("a word outside the guess dictionary is still rejected without using a row", () => {
  const e = new WordleEngine({
    answers: ["ABIDE"],
    guesses: ["ABIDE", "CRANE"],
    random: () => 0,
  });
  "SLATE".split("").forEach((c) => e.addLetter(c)); // not in guesses
  const r = e.submit();
  assert.equal(r.accepted, false);
  assert.equal(r.reason, "unknown-word");
  assert.equal(e.row, 0); // rejected guesses never consume an attempt
});

test("the target is only ever drawn from the answer pool", () => {
  // With many guess words but one answer, every draw must be that answer.
  const guesses = ["ABIDE", "CRANE", "SLATE", "STARE", "AUDIO", "RAISE"];
  for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
    const e = new WordleEngine({ answers: ["ABIDE"], guesses, random: () => r });
    assert.equal(e.target, "ABIDE");
  }
});

test("every answer is automatically an accepted guess (answers ⊆ guesses)", () => {
  // An answer missing from the guesses list must still be submittable.
  const e = new WordleEngine({
    answers: ["XYLYL"],
    guesses: ["CRANE"], // deliberately omits the answer
    random: () => 0,
  });
  "XYLYL".split("").forEach((c) => e.addLetter(c));
  const r = e.submit();
  assert.equal(r.accepted, true);
  assert.equal(r.status, GameStatus.WON);
});

test("six wrong guesses lose the game and reveal no further input", () => {
  const e = fixedTarget(); // target ABIDE
  const wrong = ["CRANE", "TOILS", "REACT", "SPEED", "ALLOY", "CRANE"];
  let last;
  wrong.forEach((w) => { w.split("").forEach((c) => e.addLetter(c)); last = e.submit(); });
  assert.equal(last.status, GameStatus.LOST);
  assert.equal(last.row, 5);
  assert.equal(last.score, 0);
  assert.equal(e.isOver, true);
  // No input accepted after the game is over.
  assert.equal(e.addLetter("A"), false);
  assert.deepEqual(e.submit(), { accepted: false, reason: "over" });
});

test("letters beyond word length are ignored", () => {
  const e = fixedTarget();
  "ABIDEXYZ".split("").forEach((c) => e.addLetter(c));
  assert.equal(e.currentGuess, "ABIDE");
});

console.log(`\n${passed} tests passed.`);
