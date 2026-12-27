/**
 * Portfolio of Kazi Hossain — front-end entry point (ES module).
 * Theme toggle, reveal-on-scroll, and guided contact agent.
 * (Topics and all D1 functionality deleted 2026-12-26.)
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

// ---------- Guided contact agent ----------
// Chat-style step-by-step collector (no LLM, no D1). On send, the browser
// POSTs to FormSubmit, which emails Muse Mail so Muse alerts Kazi.
// (FormSubmit does not deliver server-side Worker requests — client-side only.)
(function initContactAgent() {
  const log = document.getElementById("agent-log");
  const controls = document.getElementById("agent-controls");
  if (!log || !controls) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = reduced ? 0 : 550;
  const answers = {};
  // The agent sits in the Contact section at the page end. Until the visitor
  // actually interacts with it, never scroll to it or steal focus — otherwise
  // the greeting on page load yanks the page to the bottom instead of the top.
  let engaged = false;
  for (const el of [log, controls]) {
    for (const type of ["pointerdown", "keydown", "focusin"]) {
      el.addEventListener(type, () => { engaged = true; }, { once: true });
    }
  }
  const emailOk = (v) =>
    v.length <= 200 &&
    /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(v) &&
    /\.[A-Za-z]{2,}$/.test(v);

  function bubble(who, text) {
    const div = document.createElement("div");
    div.className = "agent-msg " + who;
    const p = document.createElement("p");
    p.textContent = text;
    div.appendChild(p);
    log.appendChild(div);
    if (engaged) div.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
    return div;
  }

  function assistantSay(text, next) {
    controls.replaceChildren();
    const typing = bubble("assistant", "");
    typing.setAttribute("aria-hidden", "true");
    const dots = document.createElement("span");
    dots.className = "agent-typing";
    dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
    typing.replaceChildren(dots);
    setTimeout(() => {
      typing.removeAttribute("aria-hidden");
      const p = document.createElement("p");
      p.textContent = text;
      typing.replaceChildren(p);
      if (next) next();
    }, delay);
  }

  function askText({ label, type = "text", autocomplete, inputmode, placeholder, validate, onAnswer }) {
    controls.replaceChildren();
    const row = document.createElement("form");
    row.className = "agent-input-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
    if (type !== "textarea") input.type = type;
    else input.rows = 4;
    if (autocomplete) input.autocomplete = autocomplete;
    if (inputmode) input.inputMode = inputmode;
    if (placeholder) input.placeholder = placeholder;
    input.required = true;
    lab.appendChild(input);
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "submit";
    btn.textContent = "Send";
    row.append(lab, btn);
    row.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      engaged = true;
      if (!value) { if (engaged) input.focus(); return; }
      const problem = validate ? validate(value) : null;
      if (problem) {
        bubble("user", value);
        assistantSay(problem, () => askText({ label, type, autocomplete, inputmode, placeholder, validate, onAnswer }));
        return;
      }
      bubble("user", value);
      onAnswer(value);
    });
    controls.appendChild(row);
    if (engaged) input.focus();
  }


  function stepName() {
    assistantSay("What's your name?", () =>
      askText({
        label: "Your name", autocomplete: "name", placeholder: "e.g. Alex Smith",
        validate: (v) => (v.length < 2 ? "Could you share your name? At least 2 characters, please." : v.length > 100 ? "That name looks a bit long — could you shorten it?" : null),
        onAnswer: (v) => { answers.name = v; stepEmail(); },
      }));
  }
  function stepEmail() {
    assistantSay(`Thanks, ${answers.name.split(" ")[0]}. What's your email, so Kazi can reply?`, () =>
      askText({
        label: "Your email", type: "email", autocomplete: "email", inputmode: "email",
        placeholder: "you@example.com",
        validate: (v) => (emailOk(v) ? null : "Hmm, that email doesn't look quite right. Could you check it and try again?"),
        onAnswer: (v) => { answers.email = v; stepMessage(); },
      }));
  }
  function stepMessage() {
    assistantSay("What's the message or opportunity? Share as much detail as you like — role, project, timeline, anything relevant.", () =>
      askText({
        label: "Message or opportunity", type: "textarea", placeholder: "A few sentences is perfect…",
        validate: (v) => (v.length < 10 ? "Could you add a little more detail? At least 10 characters helps Kazi understand." : v.length > 5000 ? "That's quite long — could you keep it under 5,000 characters?" : null),
        onAnswer: (v) => { answers.message = v; stepSummary(); },
      }));
  }

  function stepSummary() {
    assistantSay("Here's what I'll pass to Kazi. Look good?", () => {
      controls.replaceChildren();
      const card = document.createElement("div");
      card.className = "agent-summary";
      const dl = document.createElement("dl");
      for (const [term, value] of [
        ["Name", answers.name], ["Email", answers.email],
        ["Message or opportunity", answers.message],
      ]) {
        const row = document.createElement("div");
        const dt = document.createElement("dt"); dt.textContent = term;
        const dd = document.createElement("dd"); dd.textContent = value;
        row.append(dt, dd); dl.appendChild(row);
      }
      card.appendChild(dl);
      const actions = document.createElement("div");
      actions.className = "agent-actions";
      const send = document.createElement("button");
      send.className = "btn"; send.type = "button"; send.textContent = "Send to Kazi";
      send.addEventListener("click", () => sendMessage(send));
      const restart = document.createElement("button");
      restart.className = "btn btn-ghost"; restart.type = "button"; restart.textContent = "Edit / start over";
      restart.addEventListener("click", () => {
        Object.keys(answers).forEach((k) => delete answers[k]);
        bubble("user", "Let me start over");
        stepName();
      });
      actions.append(send, restart);
      controls.append(card, actions);
      if (engaged) send.focus();
    });
  }

  // Standard form metadata, collected silently at send time (no extra
  // questions, no permission prompts, no fingerprinting) and included as
  // extra fields in the email so Kazi can see where a message came from.
  // Server side (/api/meta): public IP, coarse city/region/country, ISP.
  // Client side: browser/device basics the page already knows. A machine
  // name, MAC address, local IP, and precise location are not available
  // to websites and are not collected.
  async function collectMetadata() {
    let server = {};
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1500);
      const res = await fetch("/api/meta", { signal: ctrl.signal, headers: { Accept: "application/json" } });
      clearTimeout(timer);
      if (res.ok) server = await res.json();
    } catch { /* metadata is best-effort; never block the message */ }

    const nav = navigator;
    const conn = nav.connection || {};
    const join = (...parts) => parts.filter(Boolean).join(", ") || undefined;
    const fields = {
      visitor_ip: server.ip,
      visitor_location: join(server.city, server.region, server.country, server.postalCode),
      visitor_isp: join(server.asOrganization, server.asn ? `ASN ${server.asn}` : undefined),
      visitor_network: join(
        server.colo ? `Cloudflare ${server.colo}` : undefined,
        server.httpProtocol,
        server.tlsVersion ? `TLS ${server.tlsVersion}` : undefined,
      ),
      visitor_device: join(
        nav.userAgentData?.platform || nav.platform,
        nav.maxTouchPoints ? `touch (${nav.maxTouchPoints} points)` : "no touch",
      ),
      visitor_browser: nav.userAgent,
      visitor_language: join(nav.language, ...(nav.languages || []).filter((l) => l !== nav.language)),
      visitor_timezone: server.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      visitor_screen: join(
        `${screen.width}x${screen.height} screen`,
        `${window.innerWidth}x${window.innerHeight} viewport`,
        window.devicePixelRatio ? `${window.devicePixelRatio}x pixel ratio` : undefined,
      ),
      visitor_connection: join(
        conn.effectiveType,
        conn.downlink ? `${conn.downlink} Mbps downlink` : undefined,
        conn.saveData ? "data saver on" : undefined,
      ),
      visitor_referrer: document.referrer || "(direct / none)",
      visitor_page: location.href,
      submitted_at: new Date().toISOString(),
    };
    return Object.fromEntries(Object.entries(fields).filter(([, v]) => v));
  }

  async function sendMessage(sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";
    try {
      const metadata = await collectMetadata();
      const res = await fetch("https://formsubmit.co/ajax/casper24@muse.ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: answers.name,
          email: answers.email,
          message: answers.message,
          ...metadata,
          _replyto: answers.email,
          _subject: `New contact message from ${location.hostname}`,
          _template: "table",
          _captcha: "false",
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === "false" || out.success === false) throw new Error("send failed");
      controls.replaceChildren();
      assistantSay("Thanks — I've passed this to Kazi. He'll reply to your email.");
    } catch {
      sendBtn.disabled = false;
      sendBtn.textContent = "Retry send";
      bubble("assistant", "Sorry, that didn't go through. You can retry, or email Kazi directly at kazi.hossain.dev@gmail.com.");
      {
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = "mailto:kazi.hossain.dev@gmail.com?subject=" +
          encodeURIComponent(`Contact from ${location.hostname}`) +
          "&body=" + encodeURIComponent(
            `Name: ${answers.name}\nEmail: ${answers.email}\n\nMessage or opportunity:\n${answers.message}`);
        a.textContent = "Email Kazi directly instead";
        p.appendChild(a);
        controls.appendChild(p);
      }
    }
  }

  assistantSay(
    "Hi, I'm Kazi's assistant. I can take your message and make sure Kazi sees it.",
    stepName,
  );
})();
