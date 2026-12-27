/**
 * Portfolio of Kazi Hossain — front-end entry point (ES module).
 * Topics UI + contact form. All data access goes through ./api.js.
 */
import {
  addComment,
  createTopic,
  deleteTopic,
  likeTopic,
  listComments,
  listTopics,
  updateTopic,
} from "./api.js";

// ---------- Theme (dark default, light toggle, persisted) ----------
(function initTheme() {
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  let stored = null;
  try { stored = localStorage.getItem("theme"); } catch { /* private mode */ }
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  let theme = stored === "light" || stored === "dark" ? stored : prefersLight ? "light" : "dark";
  function apply() {
    if (theme === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    if (toggle) {
      const isLight = theme === "light";
      toggle.textContent = isLight ? "☾ Dark" : "☀ Light";
      toggle.setAttribute("aria-pressed", String(isLight));
      toggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    }
  }
  apply();
  if (toggle) {
    toggle.addEventListener("click", () => {
      theme = theme === "light" ? "dark" : "light";
      try { localStorage.setItem("theme", theme); } catch { /* ignore */ }
      apply();
    });
  }
})();

// ---------- Reveal on scroll (reduced-motion safe) ----------
(function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("revealed"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("revealed"); io.unobserve(e.target); }
    }),
    { threshold: 0.08 },
  );
  els.forEach((el) => io.observe(el));
})();

document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Edit tokens & liked state (localStorage) ----------
// Edit tokens are returned once when a topic is created, kept in this
// browser only, and sent back to prove ownership for edit/delete.
function getTokens() {
  try {
    return JSON.parse(localStorage.getItem("topic-edit-tokens") || "{}");
  } catch {
    return {};
  }
}

function saveToken(id, token) {
  const tokens = getTokens();
  tokens[String(id)] = token;
  localStorage.setItem("topic-edit-tokens", JSON.stringify(tokens));
}

function getToken(id) {
  return getTokens()[String(id)];
}

function dropToken(id) {
  const tokens = getTokens();
  delete tokens[String(id)];
  localStorage.setItem("topic-edit-tokens", JSON.stringify(tokens));
}

// Topics this browser has already liked (the server also dedups by hashed
// IP, but IPv6 addresses rotate, so this stops double-likes for real visitors).
function getLiked() {
  try {
    return new Set(JSON.parse(localStorage.getItem("topic-liked") || "[]"));
  } catch {
    return new Set();
  }
}

function markLiked(id) {
  const liked = getLiked();
  liked.add(String(id));
  localStorage.setItem("topic-liked", JSON.stringify([...liked]));
}

// ---------- Topics ----------

const listEl = document.getElementById("topic-list");
const searchEl = document.getElementById("search");
const categoryEl = document.getElementById("category-filter");
const sortEl = document.getElementById("sort");

let topics = [];

/** Escape user content before inserting it into the page (XSS defence). */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

async function loadTopics() {
  try {
    topics = await listTopics();
    renderTopics();
  } catch {
    listEl.innerHTML = `<p class="muted">Could not load topics. Is the database connected?</p>`;
  }
}

function filteredTopics() {
  const q = searchEl.value.trim().toLowerCase();
  const cat = categoryEl.value;
  const out = topics.filter((t) => {
    const matchesQ =
      !q || t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q);
    const matchesCat = !cat || t.category === cat;
    return matchesQ && matchesCat;
  });
  if (sortEl.value === "likes") return [...out].sort((a, b) => b.like_count - a.like_count);
  return out;
}

function renderTopics() {
  const items = filteredTopics();
  if (!items.length) {
    listEl.innerHTML = `<p class="muted">No topics yet — be the first to post one above.</p>`;
    return;
  }
  listEl.innerHTML = items
    .map(
      (t) => `
    <article class="topic-card" data-id="${t.id}">
      <h3>${esc(t.title)}</h3>
      <p class="topic-meta">${esc(t.category)} · by ${esc(t.author)} · ${new Date(t.created_at + "Z").toLocaleString()}</p>
      <p>${esc(t.body)}</p>
      <div class="topic-actions">
        <button class="btn btn-small" data-action="like" ${getLiked().has(String(t.id)) ? "disabled" : ""}>♥ ${t.like_count}</button>
        <button class="btn btn-small" data-action="toggle-comments">Comments (${t.comment_count})</button>
        ${
          getToken(t.id)
            ? `
        <button class="btn btn-small" data-action="edit">Edit</button>
        <button class="btn btn-small btn-danger" data-action="delete">Delete</button>`
            : ""
        }
      </div>
      <div class="comments" hidden></div>
    </article>`,
    )
    .join("");
}

// --- Post a new topic ---
document.getElementById("topic-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = document.getElementById("topic-form-status");
  status.textContent = "Posting…";
  const data = Object.fromEntries(new FormData(e.target).entries());
  try {
    const created = await createTopic(data);
    if (created.edit_token) saveToken(created.id, created.edit_token);
    status.textContent = "Posted!";
    e.target.reset();
    await loadTopics();
  } catch (err) {
    status.textContent = `Could not post: ${err.message}`;
  }
});

// --- Topic actions: like, comments, edit, delete ---
listEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const card = e.target.closest(".topic-card");
  const id = card.dataset.id;
  const action = btn.dataset.action;

  try {
    if (action === "like") {
      const res = await likeTopic(id);
      if (res.liked) markLiked(id);
      await loadTopics();
    } else if (action === "delete") {
      if (!confirm("Delete this topic and its comments?")) return;
      await deleteTopic(id, getToken(id));
      dropToken(id);
      await loadTopics();
    } else if (action === "edit") {
      const topic = topics.find((t) => String(t.id) === id);
      card.querySelector(".topic-actions").insertAdjacentHTML(
        "afterend",
        `
        <form class="edit-form">
          <input name="title" value="${esc(topic.title)}" maxlength="120" required />
          <textarea name="body" rows="3" maxlength="2000" required>${esc(topic.body)}</textarea>
          <div><button class="btn btn-small" type="submit">Save</button></div>
        </form>`,
      );
      card.querySelector(".edit-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const data = Object.fromEntries(new FormData(ev.target).entries());
        await updateTopic(id, data, getToken(id));
        await loadTopics();
      });
      btn.disabled = true;
    } else if (action === "toggle-comments") {
      const box = card.querySelector(".comments");
      if (!box.hidden) {
        box.hidden = true;
        return;
      }
      const comments = await listComments(id);
      box.innerHTML =
        (comments.length
          ? comments
              .map((c) => `<p class="comment"><strong>${esc(c.author)}</strong>: ${esc(c.body)}</p>`)
              .join("")
          : `<p class="muted">No comments yet.</p>`) +
        `
        <form class="comment-form">
          <input name="body" placeholder="Write a comment…" maxlength="1000" required />
          <button class="btn btn-small" type="submit">Comment</button>
        </form>`;
      box.hidden = false;
      box.querySelector(".comment-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const data = Object.fromEntries(new FormData(ev.target).entries());
        await addComment(id, { ...data, author: "Anonymous" });
        await loadTopics();
      });
    }
  } catch (err) {
    alert(`That didn't work: ${err.message}`);
  }
});

searchEl.addEventListener("input", renderTopics);
categoryEl.addEventListener("change", renderTopics);
sortEl.addEventListener("change", renderTopics);

loadTopics();

// ---------- Contact form (POSTs to the Cloudflare Pages Function at /api/contact) ----------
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
  } catch {
    status.textContent = "Could not send just now — please email me directly instead.";
  }
});
