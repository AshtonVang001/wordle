// gameApi.js - word list, game recording, and stats calls.
// Loaded after api.js; adds functions to window.WordleApi and reuses its
// apiRequest() so the Bearer token and error handling stay in one place.
Object.assign(window.WordleApi, {
  // Five-letter word datasets from the server: { answers, guesses }.
  // Both are re-validated client-side. Throws if either is missing/malformed.
  async getWords() {
    const data = await apiRequest("/words.php");
    const clean = (list) =>
      (Array.isArray(list) ? list : []).filter(
        (w) => typeof w === "string" && /^[a-z]{5}$/.test(w)
      );
    const answers = clean(data.answers);
    const guesses = clean(data.guesses);
    if (answers.length === 0 || guesses.length === 0) {
      throw new Error("The word list is empty or malformed.");
    }
    return { answers, guesses };
  },

  // Logged-in players only: create a game record and get its id.
  startGame() {
    return apiRequest("/games/start.php", { method: "POST" });
  },

  // Record a finished game. The server recomputes the score itself.
  completeGame(gameId, { won, attempts, duration_seconds }) {
    return apiRequest("/games/complete.php", {
      method: "POST",
      body: { game_id: gameId, won, attempts, duration_seconds },
    });
  },

  async getStats() {
    return (await apiRequest("/games/stats.php")).stats;
  },
});
