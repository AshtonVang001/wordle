// gameApi.js - word list, game recording, and stats calls.
// Loaded after api.js; adds functions to window.WordleApi and reuses its
// apiRequest() so the Bearer token and error handling stay in one place.
Object.assign(window.WordleApi, {
  // Five-letter word list from the server. Throws if missing or malformed.
  async getWords() {
    const data = await apiRequest("/words.php");
    const words = Array.isArray(data.words) ? data.words : [];
    const valid = words.filter((w) => typeof w === "string" && /^[a-z]{5}$/.test(w));
    if (valid.length === 0) throw new Error("The word list is empty or malformed.");
    return valid;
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
