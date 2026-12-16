/**
 * Reading Cat Mascot ("Page")
 * ---------------------------
 * - Appears from the bottom-left corner of the screen with an open book & round glasses.
 * - Strictly enforces at least a 10-minute (600,000 ms) interval between
 *   automatic appearances (persisted across reloads via localStorage).
 * - Rotates check-in greetings ("yo, you good?", "hey love are you good ?", etc.)
 *   and rotates interactive replies + poem recommendations.
 */
(function () {
  const TEN_MINUTES_MS = 10 * 60 * 1000;
  const LAST_ENTRY_KEY = "ptp_mascot_last_entry_at";
  const GREETING_IDX_KEY = "ptp_mascot_greeting_idx";
  const REPLY_IDX_KEY = "ptp_mascot_reply_idx";

  const GREETINGS = [
    "yo, you good?",
    "hey love are you good ?",
    "peeking over my glasses... yo, you good?",
    "hey love are you good ? i saved a quiet stanza for you.",
    "just turned a page in the corner—how is your heart holding up today?",
    "psst. reading break check-in: hydrated and breathing alright?"
  ];

  const REPLY_SETS = {
    good: [
      "love to hear it. keep shining, poet-approved.",
      "immaculate energy. i'll go back to my chapter then.",
      "purrfect. stay gentle with yourself today, love.",
      "happy to hear it! catch you in ten+ minutes."
    ],
    tired: [
      "say less. drop your shoulders, unclench that jaw, and rest your eyes for a second.",
      "surviving still counts, love. drink some water and let a soft stanza hold you.",
      "even bookcats need naps. want me to open a quiet poem for you?",
      "honestly? same. curled up here if you need a calm verse."
    ],
    poem: [
      "say less—i just bookmarked a quiet chapter for you.",
      "adjusting my glasses... opening a verse that fits the room.",
      "coming right up, love. let the words keep you company."
    ],
    poke: [
      "careful—you'll make me lose my page!",
      "gentle head-pats accepted. yo, you still good?",
      "purr received. sending calm vibes from the corner."
    ]
  };

  let isVisible = false;
  let autoDismissTimer = null;

  function getConfigInterval() {
    const cfg = window.ANTHOLOGY_CONFIG || {};
    const configured = Number(cfg.mascotIntervalMs);
    return Number.isFinite(configured) && configured >= TEN_MINUTES_MS
      ? configured
      : TEN_MINUTES_MS;
  }

  function getLastEntryAt() {
    const raw = localStorage.getItem(LAST_ENTRY_KEY);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : null;
  }

  function setLastEntryAt(ts) {
    localStorage.setItem(LAST_ENTRY_KEY, String(ts));
  }

  function nextRotatedItem(list, storageKey) {
    const current = Number(localStorage.getItem(storageKey) || "0");
    const index = Number.isFinite(current) ? current % list.length : 0;
    localStorage.setItem(storageKey, String((index + 1) % list.length));
    return list[index];
  }

  function nextRotatedReply(category) {
    const pool = REPLY_SETS[category] || REPLY_SETS.good;
    return nextRotatedItem(pool, `${REPLY_IDX_KEY}_${category}`);
  }

  function exitToCorner() {
    const stage = document.getElementById("mascot-stage");
    const actor = document.getElementById("mascot-actor");
    const bubble = document.getElementById("mascot-bubble");
    if (!stage || !actor || !isVisible) return;

    clearTimeout(autoDismissTimer);
    if (bubble) bubble.classList.remove("visible");

    actor.classList.remove("idle", "on-screen");
    actor.classList.add("exit-corner");

    setTimeout(() => {
      actor.classList.remove("exit-corner");
      stage.hidden = true;
      isVisible = false;
    }, 820);
  }

  function showMascot({ isAutomatic = true } = {}) {
    if (isVisible) return;
    const stage = document.getElementById("mascot-stage");
    const actor = document.getElementById("mascot-actor");
    const bubble = document.getElementById("mascot-bubble");
    const lineEl = document.getElementById("mascot-line");
    const repliesEl = document.getElementById("mascot-replies");
    const followupEl = document.getElementById("mascot-followup");

    if (!stage || !actor || !bubble || !lineEl || !repliesEl || !followupEl) return;

    if (isAutomatic) {
      setLastEntryAt(Date.now());
    }

    isVisible = true;
    stage.hidden = false;
    followupEl.hidden = true;
    followupEl.innerHTML = "";
    bubble.classList.remove("visible");
    actor.classList.remove("idle", "exit-corner", "on-screen");

    // Pick rotating greeting ("yo, you good?", "hey love are you good ?", etc.)
    lineEl.textContent = nextRotatedItem(GREETINGS, GREETING_IDX_KEY);

    // Interactive reply chips
    repliesEl.innerHTML = "";
    const options = [
      { label: "i'm good", key: "good" },
      { label: "a bit tired", key: "tired" },
      { label: "send me a poem", key: "poem" }
    ];

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mascot-reply-chip";
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        clearTimeout(autoDismissTimer);
        repliesEl.innerHTML = "";
        lineEl.textContent = nextRotatedReply(opt.key);

        if (opt.key === "poem" || opt.key === "tired") {
          const poems = window.getAllPoems ? window.getAllPoems() : (window.INITIAL_POEMS || []);
          if (poems.length > 0) {
            const pick = poems[Math.floor(Math.random() * poems.length)];
            const openBtn = document.createElement("button");
            openBtn.type = "button";
            openBtn.className = "mascot-reply-chip";
            openBtn.textContent = `Read "${pick.title}"`;
            openBtn.addEventListener("click", () => {
              if (window.openPoemById) window.openPoemById(pick.id);
              exitToCorner();
            });
            followupEl.appendChild(openBtn);
            followupEl.hidden = false;
          }
        }

        const byeBtn = document.createElement("button");
        byeBtn.type = "button";
        byeBtn.className = "mascot-reply-chip";
        byeBtn.textContent = "catch you later";
        byeBtn.addEventListener("click", exitToCorner);
        followupEl.appendChild(byeBtn);
        followupEl.hidden = false;

        autoDismissTimer = setTimeout(exitToCorner, 16000);
      });
      repliesEl.appendChild(btn);
    });

    // Emerge smoothly from the bottom-left corner
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        actor.classList.add("on-screen");
      });
    });

    setTimeout(() => {
      actor.classList.add("idle");
      bubble.classList.add("visible");
    }, 650);

    // Gently tuck back into the corner if ignored for 45 seconds
    clearTimeout(autoDismissTimer);
    autoDismissTimer = setTimeout(exitToCorner, 45000);
  }

  function checkAutomaticEntry() {
    const last = getLastEntryAt();
    if (!last) return;
    if (Date.now() - last >= getConfigInterval()) {
      showMascot({ isAutomatic: true });
    }
  }

  function initMascot() {
    const closeBtn = document.getElementById("mascot-close-btn");
    const spriteBtn = document.getElementById("mascot-sprite-btn");

    if (closeBtn) {
      closeBtn.addEventListener("click", exitToCorner);
    }

    if (spriteBtn) {
      spriteBtn.addEventListener("click", () => {
        const lineEl = document.getElementById("mascot-line");
        if (lineEl && isVisible) {
          lineEl.textContent = nextRotatedReply("poke");
        }
      });
    }

    const last = getLastEntryAt();
    if (!last) {
      const firstDelay = Number((window.ANTHOLOGY_CONFIG || {}).mascotFirstVisitDelayMs) || 6500;
      setTimeout(() => {
        if (!getLastEntryAt()) {
          showMascot({ isAutomatic: true });
        }
      }, firstDelay);
    } else {
      checkAutomaticEntry();
    }

    setInterval(checkAutomaticEntry, 15000);
  }

  window.EyelessMascot = {
    init: initMascot,
    summonPreview: () => showMascot({ isAutomatic: false }),
    walkOut: exitToCorner
  };
})();
