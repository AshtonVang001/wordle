// authForm.js — handlers for the login and register forms.
// Depends on api.js (window.WordleApi).

// Where to send the user once they are authenticated.
const AUTH_REDIRECT = "play.html";

// If already logged in, there's no reason to show a login/register form.
async function redirectIfLoggedIn() {
  if (WordleApi.isLoggedIn()) {
    window.location.replace(AUTH_REDIRECT);
  }
}

function setMessage(text, type = "error") {
  const el = document.getElementById("form-message");
  if (!el) return;
  el.textContent = text || "";
  el.className = `form-message ${type}`;
}

// Show per-field errors (used by register) next to each input.
function setFieldErrors(fields = {}) {
  document.querySelectorAll("[data-error-for]").forEach((el) => {
    el.textContent = fields[el.dataset.errorFor] || "";
  });
}

function disableForm(form, disabled) {
  form.querySelectorAll("input, button").forEach((el) => {
    el.disabled = disabled;
  });
}

function initLoginForm() {
  redirectIfLoggedIn();
  const form = document.getElementById("login-form");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("");

    const username = form.username.value.trim();
    const password = form.password.value.trim();
    if (!username || !password) {
      setMessage("Please enter your username and password.");
      return;
    }

    disableForm(form, true);
    try {
      await WordleApi.login(username, password);
      window.location.href = AUTH_REDIRECT;
    } catch (err) {
      setMessage(err.message);
      disableForm(form, false);
    }
  });
}

function initRegisterForm() {
  redirectIfLoggedIn();
  const form = document.getElementById("register-form");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("");
    setFieldErrors({});

    const username = form.username.value.trim();
    const password = form.password.value.trim();
    const confirmPassword = form.confirm_password.value.trim();

    // Client-side checks mirror the server's rules (server still re-validates).
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      setFieldErrors({
        username: "Username must be 3-20 letters, digits, or underscores.",
      });
      return;
    }
    if (password.length < 6) {
      setFieldErrors({ password: "Password must have at least 6 characters." });
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirm_password: "Passwords did not match." });
      return;
    }

    disableForm(form, true);
    try {
      await WordleApi.register(username, password, confirmPassword);
      window.location.href = AUTH_REDIRECT;
    } catch (err) {
      // Prefer field-level messages; fall back to a general one.
      if (err.fields && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
      } else {
        setMessage(err.message);
      }
      disableForm(form, false);
    }
  });
}
