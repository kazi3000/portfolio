/**
 * Portfolio of Kazi Hossain — front-end entry point (ES module).
 * Theme toggle, reveal-on-scroll, and contact form.
 * (Topics UI removed 2026-12-26; backend API/data retained for possible restore.)
 */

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

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- Contact form ----------
// 1) POST /api/contact (Cloudflare Pages Function): validation + D1 storage.
// 2) On success, POST FormSubmit from the browser so the message is emailed
//    to Muse Mail and Muse can alert Kazi. This must run client-side:
//    FormSubmit does not deliver server-side (Worker/datacenter) requests.
//    Email failure still shows success — the message is stored in D1.
const form = document.getElementById("contact-form");
if (form) form.addEventListener("submit", async (event) => {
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
    try {
      const mail = await fetch("https://formsubmit.co/ajax/casper24@muse.ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          message: data.message,
          _subject: "New contact message from kazihossain.is-a.dev",
          _template: "table",
          _captcha: "false",
        }),
      });
      if (!mail.ok) console.warn("contact email via formsubmit.co status:", mail.status);
    } catch (err) {
      console.warn("contact email via formsubmit.co failed:", err?.name || "error");
    }
    status.textContent = "Thanks! Your message was sent.";
    form.reset();
  } catch {
    status.textContent = "Could not send just now — please email me directly instead.";
  }
});
