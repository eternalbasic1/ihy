/* ================================================
   IHY v2 — main.js
   Single-page routing via ?code= query param.

   URL with code    → hint view  (soft scolding)
   URL without code → form view  (decode input)
   After decode     → message view (birthday reveal)
   ================================================ */

/* ─── Easter egg ─────────────────────────────── */
console.log(
  "%cYou found another clue 🙂",
  "color:#c9a96e; font-family:serif; font-size:14px; padding:8px 0;",
);

/* ════════════════════════════════════════════════
   CUSTOMIZE — Birthday message
   ─────────────────────────────────────────────
   Each array item = one line in the reveal.
   Prefixes control the visual style:
     [dim]   → italic, muted tone
     [wish]  → large, prominent (use for the main wish)
     [sign]  → small, signature style
     ""      → empty string = breathing gap
   ════════════════════════════════════════════════ */
const BIRTHDAY_MESSAGE = [
  "[dim]I took too long.",
  "[dim]That's on me.",
  "",
  "[dim]Three months of being too angry to call.",
  "[dim]And every time I opened WhatsApp,",
  "[dim]your chat sitting right there — unread —",
  "[dim]made it worse somehow.",
  "",
  "[dim]But today felt different.",
  "[dim]I don't know if you're still waiting for anything.",
  "[dim]Maybe you stopped a while ago.",
  "[dim]Either way — this is just what I had.",
  "",
  "[dim]So — unconditionally —",
  "",
  "[wish]Happy Birthday, Idiot.",
  "",
  "[dim]There could be 10,000 things that could go wrong",
  "[dim]before this message reaches you.",
  "[dim]Maybe the universe decided this was one",
  "[dim]that shouldn't stay lost.",
  "",
  "[sign]I HATE YOU so much 🤌",
];

/*
   ════════════════════════════════════════════════
   HOW TO GENERATE YOUR ENCODED LINK
   ─────────────────────────────────────────────
   1. Open DevTools → Console
   2. Run: btoa("your secret message")
      → gives you something like "eW91ci4uLg=="
   3. Your email link becomes:
      ihy.houseofdarmoji.com?code=eW91ci4uLg==

   The input on the home page accepts that same
   base64 string. If it decodes cleanly, the
   BIRTHDAY_MESSAGE above is shown.

   If you want the decoded text to BE the message
   (instead of BIRTHDAY_MESSAGE), set:
     USE_DECODED_AS_MESSAGE = true
   below and encode the message text directly.
   ════════════════════════════════════════════════ */
const USE_DECODED_AS_MESSAGE = false;

/* ─── Init ───────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  // Fade page in
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.body.classList.add("visible");
    }),
  );

  initAudio();

  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");

  if (code) {
    showHintView(code);
  } else {
    showFormView();
  }
});

/* ════════════════════════════════════════════════
   AUDIO
   Browsers block autoplay with sound, so we start
   muted and unmute on the first user interaction
   (click, keydown, scroll — whatever comes first).
   The toggle button then lets her control it.
   ════════════════════════════════════════════════ */
function initAudio() {
  const audio = document.getElementById("bg-audio");
  const toggle = document.getElementById("audio-toggle");
  const icon = document.getElementById("audio-icon");

  if (!audio || !toggle) return;

  // Volume: soft background level
  audio.volume = 0.09;

  // Start playback on first interaction (muted, then unmute)
  let started = false;

  function startOnInteraction() {
    if (started) return;
    started = true;

    audio.muted = false;
    audio
      .play()
      .then(() => {
        toggle.classList.add("playing");
      })
      .catch(() => {
        // Autoplay still blocked — user will need to tap the toggle
      });

    document.removeEventListener("click", startOnInteraction);
    document.removeEventListener("keydown", startOnInteraction);
    document.removeEventListener("scroll", startOnInteraction);
  }

  document.addEventListener("click", startOnInteraction, { once: true });
  document.addEventListener("keydown", startOnInteraction, { once: true });
  document.addEventListener("scroll", startOnInteraction, { once: true });

  // Also start immediately (will be muted until interaction)
  audio.play().catch(() => {});

  // Toggle button — mute / unmute
  toggle.addEventListener("click", (e) => {
    e.stopPropagation(); // don't double-trigger startOnInteraction

    if (!started) {
      // First click is on the toggle itself — start & unmute
      started = true;
      audio.muted = false;
      audio
        .play()
        .then(() => {
          toggle.classList.add("playing");
          icon.textContent = "♪";
        })
        .catch(() => {});
      return;
    }

    if (audio.muted || audio.paused) {
      audio.muted = false;
      audio.play();
      toggle.classList.add("playing");
      icon.textContent = "♪";
    } else {
      audio.muted = true;
      toggle.classList.remove("playing");
      icon.textContent = "♩";
    }
  });
}

/* ════════════════════════════════════════════════
   VIEW A — HINT
   Shown when ?code= is present in the URL.
   ════════════════════════════════════════════════ */
function showHintView(code) {
  const view = document.getElementById("hint-view");
  view.style.display = "block";

  // Fill in the code display (truncate if very long)
  const codeEl = document.getElementById("url-code-text");
  if (codeEl) {
    codeEl.textContent = code.length > 32 ? code.slice(0, 30) + "…" : code;
  }

  // After animations settle, animate strikethrough on the code
  setTimeout(() => {
    const span = document.getElementById("url-code-span");
    if (span) span.classList.add("struck");
  }, 1600);

  // "→" link strips the code and goes to clean URL
  const goBtn = document.getElementById("go-domain-btn");
  if (goBtn) {
    // Build the bare origin URL (works locally and in production)
    const bare = window.location.origin + window.location.pathname;
    goBtn.href = bare;
    goBtn.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(bare);
    });
  }
}

/* ════════════════════════════════════════════════
   VIEW B — DECODE FORM
   Shown when no ?code= param.
   ════════════════════════════════════════════════ */
function showFormView() {
  const view = document.getElementById("form-view");
  const input = document.getElementById("code-input");
  const btn = document.getElementById("reveal-btn");
  const errorText = document.getElementById("error-text");

  view.style.display = "block";

  if (!btn || !input) return;

  // Enter key submits
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryDecode();
  });

  // Clear error on new input
  input.addEventListener("input", () => {
    input.classList.remove("error");
    setError("");
  });

  btn.addEventListener("click", tryDecode);

  // The one and only valid code.
  // Decodes to: "Happy Birthday. IHY 💌"
  const VALID_CODE = "SGFwcHkgQmlydGhkYXkuIElIWSDwn5KM";

  function tryDecode() {
    const raw = input.value.trim();

    if (!raw) {
      setError("You know what goes here.");
      input.classList.add("error");
      input.focus();
      return;
    }

    // Exact match only — no other code works
    if (raw !== VALID_CODE) {
      setError("That's not it.");
      input.classList.add("error");
      return;
    }

    revealMessage(BIRTHDAY_MESSAGE);
  }

  function setError(msg) {
    if (!errorText) return;
    errorText.textContent = msg;
    errorText.classList.toggle("hidden", !msg);
  }
}

/* ════════════════════════════════════════════════
   NOTIFICATION — silent ping via web3forms
   Fires the moment the code is successfully decoded.
   Sends you an email so you know she opened it.

   NOTE: This also fires when YOU test it locally.
   You can ignore those — the real one will have
   a different timestamp and referrer.
   ════════════════════════════════════════════════ */
function pingNotification() {
  const timestamp = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "short",
  });

  const data = new FormData();
  data.append("access_key", "9fac36f0-13f3-4c52-89f3-394c80e6df1a");
  data.append("name", "IHY — Birthday Site");
  data.append("email", "notify@ihy.site");
  data.append(
    "message",
    `She decoded the message.\n\nTime: ${timestamp}\nPage: ${window.location.href}`,
  );

  // Fire and forget — silent, no UI impact
  fetch("https://api.web3forms.com/submit", {
    method: "POST",
    body: data,
  }).catch(() => {});
}

/* ════════════════════════════════════════════════
   VIEW C — MESSAGE REVEAL
   Fades out the form, reveals lines one by one.
   ════════════════════════════════════════════════ */
function revealMessage(lines) {
  // Ping immediately on successful decode
  pingNotification();
  // Fade out form
  const formView = document.getElementById("form-view");
  formView.style.transition = "opacity 0.45s ease, transform 0.45s ease";
  formView.style.opacity = "0";
  formView.style.transform = "translateY(-14px)";

  setTimeout(() => {
    formView.style.display = "none";

    const sec = document.getElementById("message-section");
    sec.style.display = "block";

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        sec.classList.add("faded-in");
        renderLines(lines, () => {
          setTimeout(startConfetti, 500);
        });
      }),
    );
  }, 380);
}

/* ─── Line renderer ──────────────────────────── */
function renderLines(lines, onDone) {
  const container = document.getElementById("decoded-lines");
  if (!container) return;

  container.innerHTML = "";

  const formatted = lines.map((raw) => {
    if (!raw || raw === "") return { cls: "decoded-line break", text: "" };
    const s = String(raw);
    if (s.startsWith("[dim]"))
      return { cls: "decoded-line dim", text: s.slice(5) };
    if (s.startsWith("[wish]"))
      return { cls: "decoded-line wish", text: s.slice(6) };
    if (s.startsWith("[sign]"))
      return { cls: "decoded-line sign", text: s.slice(6) };
    return { cls: "decoded-line", text: s };
  });

  let i = 0;

  function next() {
    if (i >= formatted.length) {
      if (onDone) onDone();
      return;
    }

    const item = formatted[i++];
    const el = document.createElement("p");
    el.className = item.cls;
    el.textContent = item.text;
    if (!item.text) el.setAttribute("aria-hidden", "true");
    container.appendChild(el);

    // Break lines appear instantly (they're just spacing)
    if (item.cls.includes("break")) {
      setTimeout(next, 200);
      return;
    }

    // Trigger CSS transition
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.classList.add("visible");
      }),
    );

    setTimeout(next, 850);
  }

  setTimeout(next, 300);
}

/* ─── Smooth navigation ──────────────────────── */
function navigateTo(url) {
  document.body.style.transition = "opacity 0.4s ease";
  document.body.style.opacity = "0";
  setTimeout(() => {
    window.location.href = url;
  }, 450);
}

/* ─── Confetti ───────────────────────────────── */
function startConfetti() {
  const canvas = document.getElementById("confetti-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const palette = [
    "#c9a96e",
    "#e8e4de",
    "#8a8680",
    "#a87d4a",
    "#d4b87a",
    "#9e9088",
  ];

  const particles = Array.from({ length: 50 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight - window.innerHeight * 0.4,
    w: Math.random() * 6 + 2,
    h: Math.random() * 3 + 1,
    color: palette[Math.floor(Math.random() * palette.length)],
    speed: Math.random() * 0.5 + 0.18,
    drift: (Math.random() - 0.5) * 0.3,
    opacity: Math.random() * 0.45 + 0.1,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.018,
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      p.y += p.speed;
      p.x += p.drift;
      p.rotation += p.rotationSpeed;
      if (p.y > canvas.height + 10) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
      }
    });
    requestAnimationFrame(draw);
  }

  draw();
}
