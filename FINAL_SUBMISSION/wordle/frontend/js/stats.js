// stats.js - shows the logged-in player's cumulative stats on the Play page.
(function () {
  const panel = document.getElementById("stats");
  if (!panel) return;

  function fmt(total) {
    const p = (n) => String(n).padStart(2, "0");
    return `${p(Math.floor(total / 3600))}:${p(Math.floor((total % 3600) / 60))}:${p(total % 60)}`;
  }

  async function refresh() {
    if (!WordleApi.isLoggedIn()) { panel.hidden = true; return; }
    try {
      const s = await WordleApi.getStats();
      document.getElementById("stat-score").textContent = s.score;
      document.getElementById("stat-played").textContent = s.games_played;
      document.getElementById("stat-won").textContent = s.won;
      document.getElementById("stat-time").textContent = fmt(s.total_seconds);
      panel.hidden = false;
    } catch (err) {
      panel.hidden = true; // stats are optional; the game still works
    }
  }

  refresh();
  document.addEventListener("wordle:game-saved", refresh);
})();
