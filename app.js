// Portfolio starter — Kazi Hossain
// Live GitHub projects + working contact form (via Cloudflare Pages Function).

const GITHUB_USER = "kazi3000";

document.getElementById("year").textContent = new Date().getFullYear();

// --- Live projects from the GitHub API ---
async function loadRepos() {
  const list = document.getElementById("repo-list");
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=12`
    );
    if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
    const repos = await res.json();
    const visible = repos.filter((r) => !r.fork);
    if (!visible.length) {
      list.innerHTML = `<p class="muted">No public repositories found yet.</p>`;
      return;
    }
    list.innerHTML = visible
      .map(
        (r) => `
        <article class="repo-card">
          <h3><a href="${r.html_url}" target="_blank" rel="noopener">${r.name}</a></h3>
          <p>${r.description ? r.description : "No description yet."}</p>
          <p class="muted">${r.language ? r.language + " · " : ""}★ ${r.stargazers_count}</p>
        </article>`
      )
      .join("");
  } catch (err) {
    list.innerHTML = `<p class="muted">Could not load projects right now — see them at <a href="https://github.com/${GITHUB_USER}">github.com/${GITHUB_USER}</a>.</p>`;
  }
}

// --- Contact form (POSTs to the Cloudflare Pages Function at /api/contact) ---
const form = document.getElementById("contact-form");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("form-status");
  status.textContent = "Sending…";
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Send failed");
    status.textContent = "Thanks! Your message was sent.";
    form.reset();
  } catch (err) {
    status.textContent =
      "Could not send just now — please email me directly instead.";
  }
});

loadRepos();
