/* Set these public site settings after deploying the Apps Script service. */
const SITE_CONFIG = Object.freeze({
  appsScriptUrl: "",
  googleClientId: "",
  adminEmail: ""
});

const STORAGE_KEY = "alexPortfolioResponses";
const THEME_KEY = "alexPortfolioTheme";
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
const themeButton = document.querySelector(".theme-toggle");

menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
});
nav.addEventListener("click", event => {
  if (event.target.closest("a")) {
    nav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
  }
});

function setTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const dark = theme === "dark";
  themeButton.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
  themeButton.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
  themeButton.querySelector(".theme-label").textContent = dark ? "Light mode" : "Dark mode";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1f211e" : "#f4f1ea";
}
setTheme(localStorage.getItem(THEME_KEY) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
themeButton.addEventListener("click", () => setTheme(document.body.dataset.theme === "dark" ? "light" : "dark"));

const form = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");
function showStatus(element, message, isError = false) {
  element.textContent = message;
  element.dataset.error = String(isError);
}
function localResponses() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const response = Object.fromEntries(new FormData(form));
  response.timestamp = new Date().toISOString();
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  showStatus(formStatus, "Sending…");
  try {
    if (SITE_CONFIG.appsScriptUrl) {
      const result = await fetch(SITE_CONFIG.appsScriptUrl, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "submit", response })
      });
      const data = await result.json();
      if (!result.ok || !data.ok) throw new Error(data.error || "Message could not be sent.");
    } else {
      const responses = localResponses();
      responses.unshift(response);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
    }
    form.reset();
    showStatus(formStatus, SITE_CONFIG.appsScriptUrl ? "Thanks — your note is on its way." : "Saved on this device. Connect the Sheets service to receive messages online.");
  } catch (error) {
    showStatus(formStatus, error.message || "Something went wrong. Please try again.", true);
  } finally { submit.disabled = false; }
});

const adminLogin = document.querySelector("#admin-login");
const responseView = document.querySelector("#responses-view");
const responseList = document.querySelector("#response-list");
const adminStatus = document.querySelector("#admin-status");
function showResponseList(items) {
  responseList.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p"); empty.className = "form-status"; empty.textContent = "No messages yet."; responseList.append(empty); return;
  }
  for (const item of items) {
    const article = document.createElement("article"); article.className = "response-item";
    const header = document.createElement("div");
    const name = document.createElement("h4"); name.textContent = item.name || "(No name)";
    const email = document.createElement("a"); email.href = `mailto:${item.email || ""}`; email.textContent = item.email || ""; email.className = "form-status";
    header.append(name, email);
    const time = document.createElement("time");
    const date = new Date(item.timestamp); time.dateTime = Number.isNaN(date.valueOf()) ? "" : date.toISOString(); time.textContent = Number.isNaN(date.valueOf()) ? "" : date.toLocaleString();
    const message = document.createElement("p"); message.textContent = item.message || "";
    article.append(header, time, message); responseList.append(article);
  }
}
function openDashboard(items) { showResponseList(items); adminLogin.hidden = true; responseView.hidden = false; }
function decodeJwt(token) {
  try { return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return null; }
}
function handleGoogleCredential({ credential }) {
  const claims = decodeJwt(credential);
  if (!claims || claims.email_verified !== true || claims.email?.toLowerCase() !== SITE_CONFIG.adminEmail.toLowerCase() || claims.aud !== SITE_CONFIG.googleClientId) {
    showStatus(adminStatus, "This Google account is not approved for the inbox.", true); return;
  }
  if (!SITE_CONFIG.appsScriptUrl) {
    showStatus(adminStatus, "Google Sheets is not connected yet. Local demo responses are shown on this device only.");
    openDashboard(localResponses()); return;
  }
  showStatus(adminStatus, "Loading messages…");
  fetch(`${SITE_CONFIG.appsScriptUrl}?action=list&credential=${encodeURIComponent(credential)}`)
    .then(async result => { const data = await result.json(); if (!result.ok || !data.ok) throw new Error(data.error || "Inbox could not be loaded."); return data.responses; })
    .then(openDashboard)
    .catch(error => showStatus(adminStatus, error.message || "Inbox could not be loaded.", true));
}
function setupAdmin() {
  if (!SITE_CONFIG.googleClientId || !SITE_CONFIG.adminEmail) {
    showStatus(adminStatus, "Configure the Google client ID and approved admin email in app.js. Local demo responses use this device only."); return;
  }
  const waitForGoogle = () => {
    if (!window.google?.accounts?.id) { setTimeout(waitForGoogle, 150); return; }
    window.google.accounts.id.initialize({ client_id: SITE_CONFIG.googleClientId, callback: handleGoogleCredential, auto_select: false });
    window.google.accounts.id.renderButton(document.querySelector("#google-signin"), { theme: document.body.dataset.theme === "dark" ? "filled_black" : "outline", size: "large", text: "signin_with", shape: "pill" });
  };
  waitForGoogle();
}
setupAdmin();
document.querySelector("#admin-logout").addEventListener("click", () => { responseView.hidden = true; adminLogin.hidden = false; responseList.replaceChildren(); });
