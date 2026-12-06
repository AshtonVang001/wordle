// timer.js — counts up in whole seconds and reports each tick via a callback.

export class Timer {
  #intervalId = null;
  #startedAt = 0;

  constructor(onTick) {
    this.onTick = onTick;
  }

  start() {
    this.stop();
    this.#startedAt = Date.now();
    this.onTick?.(0);
    this.#intervalId = setInterval(() => this.onTick?.(this.elapsed()), 1000);
  }

  stop() {
    if (this.#intervalId !== null) {
      clearInterval(this.#intervalId);
      this.#intervalId = null;
    }
  }

  elapsed() {
    return Math.floor((Date.now() - this.#startedAt) / 1000);
  }
}
