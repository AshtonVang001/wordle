// api.js — backend calls for the Wordle game.
// Handles JWT-based authentication: register, login, logout, and reading the
// current user. The token is kept in localStorage and sent as a Bearer header.

// Base URL of the PHP backend. Works when the whole project is served by one
// server (e.g. `php -S localhost:8000` from the project root).
// Works at the site root (php -S) and in a subfolder such as XAMPP's htdocs/wordle.
const API_BASE = `${location.origin}${location.pathname.split("/frontend/")[0]}/backend`;

const TOKEN_KEY = "wordle_token";

// --- token storage -------------------------------------------------------

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function isLoggedIn() {
  return getToken() !== null;
}

// --- low-level request helper -------------------------------------------

// Sends a JSON request and returns the parsed body. Throws an Error whose
// `.message` is the server's error text and `.fields` holds per-field errors.
async function apiRequest(path, { method = "GET", body = null } = {}) {
  const headers = {};
  if (body !== null) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : null,
  });

  let data = {};
  try {
    data = await response.json();
  } catch (_) {
    // Non-JSON response (e.g. server crash) — leave data empty.
  }

  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong.");
    error.fields = data.fields || {};
    error.status = response.status;
    throw error;
  }
  return data;
}

// --- auth API ------------------------------------------------------------

async function register(username, password, confirmPassword) {
  const data = await apiRequest("/auth/register.php", {
    method: "POST",
    body: {
      username,
      password,
      confirm_password: confirmPassword,
    },
  });
  setToken(data.token);
  return data.user;
}

async function login(username, password) {
  const data = await apiRequest("/auth/login.php", {
    method: "POST",
    body: { username, password },
  });
  setToken(data.token);
  return data.user;
}

async function logout() {
  try {
    await apiRequest("/auth/logout.php", { method: "POST" });
  } catch (_) {
    // Logout is best-effort; clear the token regardless.
  }
  clearToken();
}

// Returns the current user, or null if not logged in / token expired.
async function currentUser() {
  if (!isLoggedIn()) return null;
  try {
    const data = await apiRequest("/auth/me.php");
    return data.user;
  } catch (err) {
    if (err.status === 401) clearToken();
    return null;
  }
}

window.WordleApi = {
  API_BASE,
  getToken,
  clearToken,
  isLoggedIn,
  register,
  login,
  logout,
  currentUser,
};
