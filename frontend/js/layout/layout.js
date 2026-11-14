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

  loginItem.innerHTML =
    `<span class="nav-user">${user.username}</span>` +
    `<button type="button" class="nav-links-logout nav-logout nav-user" id="nav-logout">Logout</button>`;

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
