async function loadLayout(layoutPath) {
  const response = await fetch(layoutPath);

  if (!response.ok) {
    throw new Error("Failed to load layout");
  }

  const html = await response.text();

  const temp = document.createElement("div");
  temp.innerHTML = html;

  const headerEl = document.getElementById("layout-header");
  const footerEl = document.getElementById("layout-footer");

  if (headerEl) headerEl.innerHTML = temp.querySelector("header").outerHTML;
  if (footerEl) footerEl.innerHTML = temp.querySelector("footer").outerHTML;

  highlightCurrentPage();
  updateNavAuth();
  setupNavToggle();
}

// Hamburger menu for narrow screens: toggle the nav list and keep the button's
// aria-expanded state in sync.
function setupNavToggle() {
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links-list");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  // Collapse the menu after following a link.
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

// Swap the "Login" nav link for the username + a Logout button when the user
// is signed in. No-op on pages that don't load api.js (window.WordleApi).
async function updateNavAuth() {
  if (!window.WordleApi) return;

  const loginLink = document.querySelector('.nav-links a[href$="login.html"]');
  if (!loginLink) return;
  const loginItem = loginLink.closest("li");

  const user = await WordleApi.currentUser();
  if (!user) return; // not logged in — leave the Login link as-is

  // Build the logged-in chip with safe DOM methods so a username can never be
  // interpreted as HTML (textContent escapes it).
  loginItem.replaceChildren();
  const nameEl = document.createElement("span");
  nameEl.className = "nav-user";
  nameEl.textContent = user.username;
  const logoutBtn = document.createElement("button");
  logoutBtn.type = "button";
  logoutBtn.className = "nav-links-logout nav-logout nav-user";
  logoutBtn.id = "nav-logout";
  logoutBtn.textContent = "Logout";
  loginItem.append(nameEl, logoutBtn);

  document.getElementById("nav-logout").addEventListener("click", async () => {
    await WordleApi.logout();
    window.location.href = "home.html";
  });
}

function highlightCurrentPage() {
  const currentPage = location.pathname.split("/").pop() || "home.html";

  document.querySelectorAll(".nav-links a").forEach((link) => {
    const linkPage = link.getAttribute("href").split("/").pop();
    if (linkPage === currentPage) {
      link.classList.add("nav-active");
    }
  });
}
