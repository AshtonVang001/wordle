(function () {
// Leaderboard: loads rows, sorts on the client, shows sort state via aria-sort.
// If your backend route or field names differ, change only the two lines marked CONFIG.
const LEADERBOARD_URL = `${API_BASE}/leaderboard.php`; // CONFIG: route (API_BASE comes from api.js)
// CONFIG: row fields used below: username, score, games_played, total_seconds, completed

const body = document.getElementById("leaderboard-body");
const statusEl = document.getElementById("leaderboard-status");
const headers = document.querySelectorAll("#leaderboard th[aria-sort]");
let rows = [];
let sort = { key: "score", dir: "desc" };

function formatTime(total) {
  const s = Math.max(0, Math.floor(Number(total) || 0));
  const p = (n) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function compare(a, b) {
  const dir = sort.dir === "asc" ? 1 : -1;
  const x = a[sort.key], y = b[sort.key];
  const c = typeof x === "string" ? x.localeCompare(y) : x - y;
  if (c !== 0) return c * dir;
  // Tie-breakers: completed games desc, total time asc, username asc
  return (b.completed - a.completed) || (a.total_seconds - b.total_seconds) || a.username.localeCompare(b.username);
}

function render() {
  rows.sort(compare);
  body.replaceChildren();
  rows.forEach((r) => {
    const tr = document.createElement("tr");
    [r.username, r.score, r.games_played, formatTime(r.total_seconds), r.completed].forEach((v) => {
      const td = document.createElement("td");
      td.textContent = v; // textContent keeps usernames from being treated as HTML
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
  headers.forEach((th) => {
    const active = th.querySelector("button").dataset.sort === sort.key;
    th.setAttribute("aria-sort", active ? (sort.dir === "asc" ? "ascending" : "descending") : "none");
    const btn = th.querySelector("button");
    btn.textContent = btn.textContent.replace(/ [\u25B2\u25BC]$/, "") + (active ? (sort.dir === "asc" ? " \u25B2" : " \u25BC") : "");
  });
  statusEl.textContent = rows.length ? `Sorted by ${sort.key.replace("_", " ")}, ${sort.dir === "asc" ? "ascending" : "descending"}.` : "No players yet. Be the first!";
}

headers.forEach((th) => {
  th.querySelector("button").addEventListener("click", (e) => {
    const key = e.currentTarget.dataset.sort;
    sort = { key, dir: sort.key === key && sort.dir === "desc" ? "asc" : "desc" };
    render();
  });
});

async function load() {
  try {
    const res = await fetch(LEADERBOARD_URL);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    rows = Array.isArray(data) ? data : data.rows;
    if (!Array.isArray(rows)) throw new Error("bad data");
    render();
  } catch (err) {
    statusEl.textContent = "Could not load the leaderboard (" + err.message + "). Please try again later.";
    console.error("Leaderboard error:", err);
  }
}
load();
})();