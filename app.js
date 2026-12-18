/**
 * THIS IS POETRY — Visitor Anthology Experience
 * ---------------------------------------------
 * - Time-based dual UI theme switching:
 *   * Daylight (06:00 - 17:59): Muted Parchment & Etched Ink Portrait (Theme 1)
 *   * Night (18:00 - 05:59):    Midnight Sky & Stippled Clouds (Theme 2)
 * - Netflix-style "THIS IS POETRY / INK · SILENCE · VERSES / Privilege The Poet" intro
 * - Visitor read, search, bookmark, quote-link share, PNG quote card, and comment-to-email
 */
(function () {
  const CUSTOM_POEMS_KEY = "ptp_custom_poems_v1";
  const SAVED_POEMS_KEY = "ptp_saved_poems_v1";
  const COMMENTS_KEY = "ptp_poem_comments_v1";
  const EMAIL_CFG_KEY = "ptp_email_config_v1";
  const THEME_OVERRIDE_KEY = "ptp_session_theme_override_v1";

  const PILLAR_META = {
    phantom: { numeral: "I", label: "I. PHANTOM" },
    release: { numeral: "II", label: "II. RELEASE" },
    thought: { numeral: "III", label: "III. THOUGHT" }
  };

  let activeFilter = "all";
  let searchQuery = "";
  let currentPoemId = null;
  let pendingQuotedLine = "";
  let lastSelectedText = "";
  let introTimer = null;
  let introExitTimer = null;

  // ---------------- THEME SCHEDULER (5 EDITIONS) ----------------
  const THEME_ORDER = ["parchment", "nocturne", "bordo", "green", "cream"];
  const THEME_META = {
    parchment: {
      pill: "Day · Parchment",
      seal: "Literary Escape",
      eyebrow: "THIS IS POETRY · PRIVILEGE THE POET",
      cta: "enter the anthology",
      label: "Daylight Parchment"
    },
    nocturne: {
      pill: "Night · Clouds",
      seal: "Night Edition",
      eyebrow: "NOCTURNE EDITION · PRIVILEGE THE POET",
      cta: "enter the night anthology",
      label: "Midnight Clouds"
    },
    bordo: {
      pill: "Bordo · Velvet",
      seal: "Bordo Edition",
      eyebrow: "BORDO EDITION · PRIVILEGE THE POET",
      cta: "enter the anthology",
      label: "Bordo (#6C151E)"
    },
    green: {
      pill: "Green · Pine",
      seal: "Emerald Edition",
      eyebrow: "EMERALD EDITION · PRIVILEGE THE POET",
      cta: "enter the anthology",
      label: "Deep Green (#0F3D3A)"
    },
    cream: {
      pill: "Cream · Salon",
      seal: "Cream Edition",
      eyebrow: "CREAM SALON · PRIVILEGE THE POET",
      cta: "enter the anthology",
      label: "Warm Cream (#F5DABF)"
    }
  };

  function getScheduledThemeForNow() {
    const cfg = window.ANTHOLOGY_CONFIG || {};
    const dayStart = Number.isFinite(Number(cfg.dayStartHour)) ? Number(cfg.dayStartHour) : 6;
    const nightStart = Number.isFinite(Number(cfg.nightStartHour)) ? Number(cfg.nightStartHour) : 18;
    const hour = new Date().getHours();
    return hour >= dayStart && hour < nightStart ? "parchment" : "nocturne";
  }

  function getActiveTheme() {
    const sessionOverride = sessionStorage.getItem(THEME_OVERRIDE_KEY);
    if (THEME_ORDER.includes(sessionOverride)) {
      return sessionOverride;
    }
    return getScheduledThemeForNow();
  }

  function applyTheme(themeName) {
    const safeTheme = THEME_ORDER.includes(themeName) ? themeName : "parchment";
    const meta = THEME_META[safeTheme];
    document.documentElement.setAttribute("data-theme", safeTheme);

    const pillLabel = document.getElementById("theme-pill-label");
    const sealCaption = document.getElementById("hero-seal-caption");
    const eyebrow = document.getElementById("hero-eyebrow-text");
    const ctaLabel = document.getElementById("hero-cta-label");
    const drawerNote = document.getElementById("drawer-theme-note");

    if (pillLabel) pillLabel.textContent = meta.pill;
    if (sealCaption) sealCaption.textContent = meta.seal;
    if (eyebrow) eyebrow.textContent = meta.eyebrow;
    if (ctaLabel) ctaLabel.textContent = meta.cta;

    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-set-theme") === safeTheme);
    });

    if (drawerNote) {
      const override = sessionStorage.getItem(THEME_OVERRIDE_KEY);
      drawerNote.textContent = override
        ? `Active: ${meta.label} (previewed for this session). Fresh visits switch automatically by time of day.`
        : `Auto-selected ${meta.label} for your local time. Pick any swatch below to switch.`;
    }
  }

  function initThemeScheduler() {
    applyTheme(getActiveTheme());

    const selectTheme = (themeName) => {
      sessionStorage.setItem(THEME_OVERRIDE_KEY, themeName);
      applyTheme(themeName);
      showToast(`Switched to ${THEME_META[themeName].label}.`);
    };

    const cycleTheme = () => {
      const current = getActiveTheme();
      const next = THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length];
      selectTheme(next);
    };

    const resetAutoTheme = () => {
      sessionStorage.removeItem(THEME_OVERRIDE_KEY);
      const scheduled = getScheduledThemeForNow();
      applyTheme(scheduled);
      showToast(`Synced to local time (${THEME_META[scheduled].label}).`);
    };

    const pill = document.getElementById("theme-toggle-pill");
    const drawerToggle = document.getElementById("drawer-theme-toggle");
    const drawerAuto = document.getElementById("drawer-theme-auto");
    if (pill) pill.addEventListener("click", cycleTheme);
    if (drawerToggle) drawerToggle.addEventListener("click", cycleTheme);
    if (drawerAuto) drawerAuto.addEventListener("click", resetAutoTheme);

    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => selectTheme(btn.getAttribute("data-set-theme")));
    });

    setInterval(() => {
      if (!sessionStorage.getItem(THEME_OVERRIDE_KEY)) {
        applyTheme(getScheduledThemeForNow());
      }
    }, 60000);
  }

  // ---------------- STORAGE HELPERS ----------------
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getEmailConfig() {
    const base = window.ANTHOLOGY_CONFIG || {};
    const override = readJson(EMAIL_CFG_KEY, {});
    return {
      ownerEmail: override.ownerEmail || base.ownerEmail || "",
      deliveryProvider: override.deliveryProvider || base.deliveryProvider || "formsubmit",
      web3formsKey: override.web3formsKey || base.web3formsKey || "",
      serverlessEndpoint: override.serverlessEndpoint || base.serverlessEndpoint || "/api/comment"
    };
  }

  function getCustomPoems() {
    return readJson(CUSTOM_POEMS_KEY, []);
  }

  function getAllPoems() {
    const custom = getCustomPoems().map((p) => ({
      ...p,
      copyright: p.copyright || "© Privilege The Poet.",
      isCustom: true
    }));
    const initial = (window.INITIAL_POEMS || []).map((p) => ({
      ...p,
      copyright: p.copyright || "© Privilege The Poet.",
      isCustom: false
    }));
    return [...custom, ...initial];
  }

  function getSavedIds() {
    return readJson(SAVED_POEMS_KEY, []);
  }

  function toggleSavedId(id) {
    const current = getSavedIds();
    const exists = current.includes(id);
    const updated = exists ? current.filter((x) => x !== id) : [...current, id];
    writeJson(SAVED_POEMS_KEY, updated);
    updateSavedCounters();
    return !exists;
  }

  function getCommentsForPoem(poemId) {
    const all = readJson(COMMENTS_KEY, {});
    return all[poemId] || [];
  }

  function addCommentLocally(poemId, entry) {
    const all = readJson(COMMENTS_KEY, {});
    const list = all[poemId] || [];
    all[poemId] = [entry, ...list];
    writeJson(COMMENTS_KEY, all);
  }

  // ---------------- VIDEO-INSPIRED 6-BEAT INTRO CURTAIN + ZOOM-THROUGH-O PORTAL ----------------
  const INTRO_BEATS = [
    { word: "HELLO", isPoet: false, duration: 760 },
    { word: "AKWAABA", isPoet: false, duration: 760 },
    { word: "ATUU", isPoet: false, duration: 760 },
    { word: "WELCOME", isPoet: false, duration: 760 },
    { word: "THIS IS POETRY", isPoet: false, duration: 960 },
    { word: "BY PRIVILEGE THE POET", isPoet: true, duration: 1150 }
  ];

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function hideIntroCurtain(immediate = false, skipped = false) {
    const curtain = document.getElementById("intro-curtain");
    const stage = curtain ? curtain.querySelector(".intro-stage") : null;
    if (!curtain) return;

    clearTimeout(introTimer);
    clearTimeout(introExitTimer);
    introTimer = null;
    introExitTimer = null;

    if (immediate) {
      document.body.classList.remove("intro-active", "intro-primed", "intro-morph-in");
      if (stage) stage.style.transformOrigin = "";
      curtain.hidden = true;
      curtain.classList.remove("intro-exit", "intro-skip-exit");
      return;
    }

    const oPortal = document.getElementById("intro-o-portal");
    const usePortalZoom = !skipped && Boolean(oPortal) && !prefersReducedMotion();

    if (usePortalZoom && stage) {
      // Lock zoom origin onto the visual center of the "O" in "POET"
      const stageRect = stage.getBoundingClientRect();
      const oRect = oPortal.getBoundingClientRect();
      const rawX = oRect.left + oRect.width / 2 - stageRect.left;
      const rawY = oRect.top + oRect.height / 2 - stageRect.top;
      const originX = Math.max(0, Math.min(stageRect.width, rawX));
      const originY = Math.max(0, Math.min(stageRect.height, rawY));
      stage.style.transformOrigin = `${originX.toFixed(1)}px ${originY.toFixed(1)}px`;
      void stage.offsetWidth;
    } else if (stage) {
      stage.style.transformOrigin = "center center";
      void stage.offsetWidth;
    }

    curtain.classList.remove("intro-exit", "intro-skip-exit");
    curtain.classList.add(usePortalZoom ? "intro-exit" : "intro-skip-exit");
    document.body.classList.remove("intro-active");

    requestAnimationFrame(() => {
      document.body.classList.add("intro-morph-in");
    });

    const cleanupDelay = usePortalZoom ? 880 : 480;
    introExitTimer = setTimeout(() => {
      curtain.hidden = true;
      curtain.classList.remove("intro-exit", "intro-skip-exit");
      if (stage) stage.style.transformOrigin = "";
      document.body.classList.remove("intro-primed", "intro-morph-in");
      introExitTimer = null;
    }, cleanupDelay);
  }

  function playIntroCurtain() {
    const curtain = document.getElementById("intro-curtain");
    const wordEl = document.getElementById("intro-cycle-word");
    const stage = curtain ? curtain.querySelector(".intro-stage") : null;
    const dots = document.querySelectorAll(".intro-dot");
    if (!curtain || !wordEl) return;

    clearTimeout(introTimer);
    clearTimeout(introExitTimer);
    introTimer = null;
    introExitTimer = null;

    if (stage) stage.style.transformOrigin = "center center";
    document.body.classList.remove("intro-morph-in");
    document.body.classList.add("intro-active", "intro-primed");
    curtain.hidden = false;
    curtain.classList.remove("intro-exit", "intro-skip-exit");

    const reduceMotion = prefersReducedMotion();
    let step = 0;
    function showBeat() {
      if (step >= INTRO_BEATS.length) {
        hideIntroCurtain(false, false);
        return;
      }

      const beat = INTRO_BEATS[step];
      wordEl.classList.remove("is-poet");
      wordEl.style.animation = "none";
      void wordEl.offsetWidth;
      wordEl.style.animation = "";

      if (beat.isPoet) {
        wordEl.innerHTML = 'BY PRIVILEGE THE P<span id="intro-o-portal" class="intro-o-portal">O</span>ET';
        wordEl.classList.add("is-poet");
      } else {
        wordEl.textContent = beat.word;
      }

      dots.forEach((d, idx) => d.classList.toggle("active", idx === step));
      step += 1;
      const delay = reduceMotion ? Math.round(beat.duration * 0.72) : beat.duration;
      introTimer = setTimeout(showBeat, delay);
    }

    showBeat();
  }

  // ---------------- UI UTILITIES ----------------
  let toastTimeout = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildShareUrl(poemId, quoteText) {
    const url = new URL(window.location.href);
    url.hash = "";
    url.searchParams.set("poem", poemId);
    if (quoteText && quoteText.trim()) {
      url.searchParams.set("quote", quoteText.trim());
    } else {
      url.searchParams.delete("quote");
    }
    return url.toString();
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fallback below
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function updateSavedCounters() {
    const count = getSavedIds().length;
    const top = document.getElementById("saved-count-top");
    const drawer = document.getElementById("saved-count-drawer");
    if (top) top.textContent = String(count);
    if (drawer) drawer.textContent = String(count);
  }

  // ---------------- ANTHOLOGY RENDERING ----------------
  function renderAnthology() {
    const grid = document.getElementById("poem-grid");
    if (!grid) return;

    const saved = getSavedIds();
    const query = searchQuery.trim().toLowerCase();

    const filtered = getAllPoems().filter((poem) => {
      if (activeFilter === "saved" && !saved.includes(poem.id)) return false;
      if (activeFilter !== "all" && activeFilter !== "saved" && poem.pillar !== activeFilter) return false;
      if (!query) return true;
      const hay = `${poem.title} ${poem.epigraph || ""} ${poem.body} ${poem.pillar}`.toLowerCase();
      return hay.includes(query);
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>No verses matched this filter yet.</p>
          <button type="button" class="ghost-btn small" id="reset-filters-btn">Show All Chapters</button>
        </div>
      `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          setFilter("all");
          searchQuery = "";
          const searchEl = document.getElementById("poem-search");
          if (searchEl) searchEl.value = "";
          renderAnthology();
        });
      }
      return;
    }

    grid.innerHTML = filtered
      .map((poem) => {
        const meta = PILLAR_META[poem.pillar] || PILLAR_META.phantom;
        const isSaved = saved.includes(poem.id);
        const commentCount = getCommentsForPoem(poem.id).length;
        const lines = poem.body.split("\n").filter((l) => l.trim().length > 0).slice(0, 4).join("\n");

        return `
          <article class="poem-card" data-poem-id="${escapeHtml(poem.id)}">
            <span class="poem-card-numeral" aria-hidden="true">${escapeHtml(poem.numeral || meta.numeral)}</span>
            <div>
              <div class="poem-card-meta">
                <span>${escapeHtml(meta.label)}</span>
                <span>&middot;</span>
                <span>${escapeHtml(poem.readingTime || "1 min read")}</span>
              </div>
              <h3 class="poem-card-title" data-open-poem="${escapeHtml(poem.id)}">${escapeHtml(poem.title)}</h3>
              <p class="poem-card-excerpt">${escapeHtml(lines)}...</p>
              <p class="poem-card-copyright">${escapeHtml(poem.copyright)}</p>
            </div>
            <div class="poem-card-footer">
              <button type="button" class="card-text-btn" data-open-poem="${escapeHtml(poem.id)}">
                Read Poem &rarr;
              </button>
              <div class="card-action-group">
                <button type="button" class="card-text-btn" data-share-poem="${escapeHtml(poem.id)}">Share</button>
                <button type="button" class="card-text-btn ${isSaved ? "saved" : ""}" data-save-poem="${escapeHtml(poem.id)}">
                  ${isSaved ? "Saved" : "Pocket"}
                </button>
                <span class="mono-caption" style="margin:0" title="Reader whispers">${commentCount}w</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-open-poem]").forEach((el) => {
      el.addEventListener("click", () => openPoemReader(el.getAttribute("data-open-poem")));
    });

    grid.querySelectorAll("[data-share-poem]").forEach((el) => {
      el.addEventListener("click", async () => {
        const id = el.getAttribute("data-share-poem");
        const link = buildShareUrl(id);
        const copied = await copyToClipboard(link);
        showToast(copied ? "Poem link copied to clipboard." : link);
      });
    });

    grid.querySelectorAll("[data-save-poem]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-save-poem");
        const nowSaved = toggleSavedId(id);
        showToast(nowSaved ? "Saved to your reading pocket." : "Removed from pocket.");
        renderAnthology();
      });
    });
  }

  function setFilter(filterName) {
    activeFilter = filterName;
    document.querySelectorAll(".filter-tab").forEach((tab) => {
      const match = tab.getAttribute("data-filter") === filterName;
      tab.classList.toggle("active", match);
      tab.setAttribute("aria-selected", match ? "true" : "false");
    });
    renderAnthology();
  }

  // ---------------- POEM READER MODAL ----------------
  function renderHighlightedBody(body, highlightQuote) {
    const safeBody = escapeHtml(body);
    if (!highlightQuote || !highlightQuote.trim()) return safeBody;
    const safeQuote = escapeHtml(highlightQuote.trim());
    const idx = safeBody.toLowerCase().indexOf(safeQuote.toLowerCase());
    if (idx === -1) return safeBody;
    const before = safeBody.slice(0, idx);
    const match = safeBody.slice(idx, idx + safeQuote.length);
    const after = safeBody.slice(idx + safeQuote.length);
    return `${before}<mark class="ink-highlight">${match}</mark>${after}`;
  }

  function renderComments(poemId) {
    const listEl = document.getElementById("comments-list");
    if (!listEl) return;
    const comments = getCommentsForPoem(poemId);

    if (comments.length === 0) {
      listEl.innerHTML = `<p class="mono-caption">No whispers on this poem yet. Be the first to leave one.</p>`;
      return;
    }

    listEl.innerHTML = comments
      .map(
        (c) => `
      <div class="comment-item">
        <div class="comment-item-head">
          <span class="comment-item-author">${escapeHtml(c.author)}</span>
          <span>${escapeHtml(c.dateLabel)}</span>
        </div>
        ${c.quote ? `<p class="comment-item-quote">"${escapeHtml(c.quote)}"</p>` : ""}
        <p class="comment-item-body">${escapeHtml(c.message)}</p>
      </div>
    `
      )
      .join("");
  }

  function openPoemReader(poemId, highlightQuote = "") {
    const poem = getAllPoems().find((p) => p.id === poemId);
    if (!poem) return;

    currentPoemId = poem.id;
    const meta = PILLAR_META[poem.pillar] || PILLAR_META.phantom;

    const modal = document.getElementById("poem-modal");
    const sheet = modal.querySelector(".modal-sheet");
    sheet.classList.remove("focus-mode");
    document.getElementById("toggle-focus-btn").textContent = "Chapbook Focus";

    document.getElementById("reader-pillar-badge").textContent = meta.label;
    document.getElementById("reader-date").textContent = `${poem.date || ""} · ${poem.readingTime || "1 min read"}`;
    document.getElementById("reader-title").textContent = poem.title;

    const epigraphEl = document.getElementById("reader-epigraph");
    epigraphEl.textContent = poem.epigraph || "";
    epigraphEl.hidden = !poem.epigraph;

    const quoteCallout = document.getElementById("reader-shared-quote-callout");
    const quoteTextEl = document.getElementById("reader-shared-quote-text");
    if (highlightQuote && highlightQuote.trim()) {
      quoteCallout.hidden = false;
      quoteTextEl.textContent = `"${highlightQuote.trim()}"`;
    } else {
      quoteCallout.hidden = true;
    }

    const bodyEl = document.getElementById("reader-body");
    bodyEl.innerHTML = renderHighlightedBody(poem.body, highlightQuote);

    const copyrightEl = document.getElementById("reader-copyright");
    if (copyrightEl) {
      copyrightEl.textContent = poem.copyright || "© Privilege The Poet.";
    }

    const noteEl = document.getElementById("reader-author-note");
    if (poem.authorNote) {
      noteEl.hidden = false;
      noteEl.textContent = `Poet's marginalia: ${poem.authorNote}`;
    } else {
      noteEl.hidden = true;
    }

    const bookmarkBtn = document.getElementById("reader-bookmark-btn");
    bookmarkBtn.textContent = getSavedIds().includes(poem.id) ? "Saved" : "Save";

    setPendingQuote("");
    document.getElementById("comment-delivery-status").textContent = "";
    renderComments(poem.id);

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closePoemReader() {
    const modal = document.getElementById("poem-modal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    hideSelectionToolbar();
  }

  function setPendingQuote(quote) {
    pendingQuotedLine = (quote || "").trim();
    const wrap = document.getElementById("comment-quote-preview");
    const text = document.getElementById("comment-quote-text");
    if (!wrap || !text) return;
    if (pendingQuotedLine) {
      text.textContent = pendingQuotedLine;
      wrap.hidden = false;
    } else {
      wrap.hidden = true;
      text.textContent = "";
    }
  }

  // ---------------- SELECTION QUOTE TOOLBAR ----------------
  function hideSelectionToolbar() {
    const bar = document.getElementById("selection-toolbar");
    if (bar) bar.hidden = true;
  }

  function handlePoemSelection() {
    const bodyEl = document.getElementById("reader-body");
    const toolbar = document.getElementById("selection-toolbar");
    if (!bodyEl || !toolbar) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      hideSelectionToolbar();
      return;
    }

    const selected = sel.toString().trim();
    if (selected.length < 4 || !bodyEl.contains(sel.anchorNode)) {
      hideSelectionToolbar();
      return;
    }

    lastSelectedText = selected;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    toolbar.hidden = false;

    const top = Math.max(12, rect.top - 44);
    const left = Math.min(window.innerWidth - 280, Math.max(12, rect.left));
    toolbar.style.top = `${top}px`;
    toolbar.style.left = `${left}px`;
  }

  // ---------------- QUOTE CARD GENERATOR (ADAPTS TO ACTIVE THEME) ----------------
  function wrapCanvasText(ctx, text, maxWidth) {
    const paragraphs = String(text || "").split("\n");
    const lines = [];
    paragraphs.forEach((para) => {
      if (!para.trim()) {
        lines.push("");
        return;
      }
      const words = para.split(/\s+/);
      let line = "";
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      });
      if (line) lines.push(line);
    });
    return lines;
  }

  function renderQuoteCardCanvas(poem, quoteText) {
    const canvas = document.getElementById("qc-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const theme = getActiveTheme();

    const CARD_PALETTES = {
      parchment: { bg: "#E3DACB", fg: "#1B1A18", muted: "#45403A", line: "rgba(27, 26, 24, 0.25)", wm: "rgba(27, 26, 24, 0.055)" },
      nocturne:  { bg: "#081E35", fg: "#E4EAF2", muted: "#9EB1C8", line: "rgba(212, 224, 240, 0.28)", wm: "rgba(228, 234, 242, 0.06)" },
      bordo:     { bg: "#6C151E", fg: "#F5DABF", muted: "#D7B292", line: "rgba(245, 218, 191, 0.28)", wm: "rgba(245, 218, 191, 0.06)" },
      green:     { bg: "#0F3D3A", fg: "#F5DABF", muted: "#CBB194", line: "rgba(245, 218, 191, 0.28)", wm: "rgba(245, 218, 191, 0.06)" },
      cream:     { bg: "#F5DABF", fg: "#1B1A18", muted: "#6C151E", line: "rgba(108, 21, 30, 0.25)", wm: "rgba(15, 61, 58, 0.07)" }
    };
    const pal = CARD_PALETTES[theme] || CARD_PALETTES.parchment;

    // Background adapts to active edition
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    if (theme === "nocturne") {
      ctx.fillStyle = "rgba(182, 198, 218, 0.14)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.arc(170, h - 90, 120, Math.PI, 0);
      ctx.arc(360, h - 130, 150, Math.PI, 0);
      ctx.arc(580, h - 95, 130, Math.PI, 0);
      ctx.arc(790, h - 75, 110, Math.PI, 0);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, w - 84, h - 84);

    const meta = PILLAR_META[poem.pillar] || PILLAR_META.phantom;
    ctx.fillStyle = pal.wm;
    ctx.font = 'italic 600 260px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = "right";
    ctx.fillText(poem.numeral || meta.numeral, w - 88, h - 110);

    ctx.textAlign = "left";
    ctx.fillStyle = pal.muted;
    ctx.font = '700 18px "Space Mono", monospace';
    ctx.fillText(`THIS IS POETRY · ${meta.label}`, 86, 112);

    ctx.fillStyle = pal.fg;
    ctx.font = 'italic 600 42px "Cormorant Garamond", Georgia, serif';
    const wrapped = wrapCanvasText(ctx, quoteText, w - 172).slice(0, 11);
    let y = 250;
    wrapped.forEach((ln) => {
      ctx.fillText(ln, 86, y);
      y += 54;
    });

    ctx.strokeStyle = pal.line;
    ctx.beginPath();
    ctx.moveTo(86, h - 150);
    ctx.lineTo(w - 86, h - 150);
    ctx.stroke();

    ctx.fillStyle = pal.fg;
    ctx.font = '700 30px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`— ${poem.title}`, 86, h - 102);

    const copyrightText = poem.copyright || "© Privilege The Poet.";
    ctx.fillStyle = pal.muted;
    ctx.font = '700 16px "Space Mono", monospace';
    ctx.textAlign = "right";
    ctx.fillText(copyrightText, w - 86, h - 102);
  }

  function openQuoteCardModal(initialQuote) {
    const poem = getAllPoems().find((p) => p.id === currentPoemId);
    if (!poem) return;

    const modal = document.getElementById("quote-card-modal");
    const input = document.getElementById("qc-text-input");
    const defaultExcerpt = poem.body.split("\n\n")[0] || poem.body.split("\n").slice(0, 4).join("\n");
    input.value = (initialQuote || defaultExcerpt).trim();

    renderQuoteCardCanvas(poem, input.value);

    const nativeShareBtn = document.getElementById("qc-native-share-btn");
    nativeShareBtn.hidden = !navigator.share;

    document.getElementById("qc-status").textContent = "";
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeQuoteCardModal() {
    const modal = document.getElementById("quote-card-modal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  // ---------------- DIRECT-TO-AUTHOR EMAIL ROUTING ----------------
  function buildMailtoFallback(cfg, payload) {
    const subject = encodeURIComponent(`[THIS IS POETRY] Whisper on "${payload.poemTitle}"`);
    const lines = [
      `Poem: ${payload.poemTitle}`,
      `Link: ${payload.poemUrl}`,
      payload.quote ? `Quoted Stanza: "${payload.quote}"` : "",
      `From: ${payload.author}${payload.replyEmail ? ` (${payload.replyEmail})` : ""}`,
      "",
      payload.message
    ].filter(Boolean);
    const body = encodeURIComponent(lines.join("\n"));
    return `mailto:${encodeURIComponent(cfg.ownerEmail || "")}?subject=${subject}&body=${body}`;
  }

  async function deliverCommentEmail(payload) {
    const cfg = getEmailConfig();

    if (cfg.deliveryProvider === "serverless") {
      const res = await fetch(cfg.serverlessEndpoint || "/api/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Serverless mail delivery failed");
      return { mode: "remote", note: "Your whisper has been delivered to Privilege The Poet's inbox." };
    }

    const hasTarget = cfg.ownerEmail && cfg.ownerEmail !== "your-email@example.com";
    if (!hasTarget || cfg.deliveryProvider === "mailto") {
      return {
        mode: "mailto",
        mailtoUrl: buildMailtoFallback(cfg, payload),
        note: "Your whisper was saved on this page."
      };
    }

    if (cfg.deliveryProvider === "web3forms" && cfg.web3formsKey) {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: cfg.web3formsKey,
          subject: `[THIS IS POETRY] "${payload.poemTitle}" — from ${payload.author}`,
          from_name: payload.author,
          replyto: payload.replyEmail || undefined,
          poem_title: payload.poemTitle,
          poem_url: payload.poemUrl,
          quoted_stanza: payload.quote || "(none)",
          message: payload.message
        })
      });
      if (!res.ok) throw new Error("Web3Forms request failed");
      return { mode: "remote", note: "Your whisper has been sent directly to Privilege The Poet's inbox." };
    }

    const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(cfg.ownerEmail)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `[THIS IS POETRY] "${payload.poemTitle}" — from ${payload.author}`,
        _replyto: payload.replyEmail || undefined,
        _template: "table",
        poem_title: payload.poemTitle,
        poem_link: payload.poemUrl,
        quoted_stanza: payload.quote || "(full poem)",
        reader_name: payload.author,
        reader_email: payload.replyEmail || "not provided",
        comment: payload.message
      })
    });

    if (!res.ok) throw new Error("FormSubmit delivery failed");
    return {
      mode: "remote",
      note: "Your whisper has been sent directly to Privilege The Poet's inbox."
    };
  }

  // ---------------- DRAWER ----------------
  function openDrawer() {
    const drawer = document.getElementById("nav-drawer");
    const btn = document.getElementById("open-drawer-btn");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    if (btn) btn.setAttribute("aria-expanded", "true");
  }

  function closeDrawer() {
    const drawer = document.getElementById("nav-drawer");
    const btn = document.getElementById("open-drawer-btn");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  // ---------------- INITIALIZATION ----------------
  function init() {
    window.getAllPoems = getAllPoems;
    window.openPoemById = (id) => openPoemReader(id);

    initThemeScheduler();

    const params = new URLSearchParams(window.location.search);
    const sharedPoem = params.get("poem");
    const sharedQuote = params.get("quote") || "";

    if (sharedPoem) {
      hideIntroCurtain(true);
    } else {
      playIntroCurtain();
    }

    document.getElementById("skip-intro-btn").addEventListener("click", () => hideIntroCurtain(false, true));
    document.getElementById("drawer-replay-intro").addEventListener("click", () => {
      closeDrawer();
      playIntroCurtain();
    });
    document.getElementById("footer-replay-intro").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      playIntroCurtain();
    });

    updateSavedCounters();
    renderAnthology();

    document.getElementById("hero-featured-btn").addEventListener("click", () => {
      const poems = getAllPoems();
      if (poems.length > 0) openPoemReader(poems[0].id);
    });

    document.querySelectorAll("[data-pillar-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pillar = btn.getAttribute("data-pillar-filter");
        setFilter(pillar);
        document.getElementById("anthology").scrollIntoView({ behavior: "smooth" });
      });
    });

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => setFilter(tab.getAttribute("data-filter")));
    });

    const searchEl = document.getElementById("poem-search");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        renderAnthology();
      });
    }

    document.getElementById("open-drawer-btn").addEventListener("click", openDrawer);
    document.querySelectorAll("[data-close-drawer]").forEach((el) => el.addEventListener("click", closeDrawer));

    document.getElementById("drawer-filter-saved").addEventListener("click", () => {
      closeDrawer();
      setFilter("saved");
      document.getElementById("anthology").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("open-saved-pill").addEventListener("click", () => {
      setFilter("saved");
      document.getElementById("anthology").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("drawer-summon-mascot").addEventListener("click", () => {
      closeDrawer();
      if (window.EyelessMascot) window.EyelessMascot.summonPreview();
    });

    document.getElementById("footer-summon-mascot").addEventListener("click", () => {
      if (window.EyelessMascot) window.EyelessMascot.summonPreview();
    });

    document.querySelectorAll("[data-close-poem]").forEach((el) => el.addEventListener("click", closePoemReader));

    document.getElementById("toggle-focus-btn").addEventListener("click", (e) => {
      const sheet = document.querySelector("#poem-modal .modal-sheet");
      const active = sheet.classList.toggle("focus-mode");
      e.target.textContent = active ? "Exit Focus" : "Chapbook Focus";
    });

    document.getElementById("reader-bookmark-btn").addEventListener("click", (e) => {
      if (!currentPoemId) return;
      const saved = toggleSavedId(currentPoemId);
      e.target.textContent = saved ? "Saved" : "Save";
      renderAnthology();
    });

    document.getElementById("reader-share-poem-btn").addEventListener("click", async () => {
      if (!currentPoemId) return;
      const poem = getAllPoems().find((p) => p.id === currentPoemId);
      const link = buildShareUrl(currentPoemId);
      if (navigator.share && poem) {
        try {
          await navigator.share({ title: poem.title, text: poem.epigraph || poem.title, url: link });
          return;
        } catch {
          // fall through
        }
      }
      const copied = await copyToClipboard(link);
      showToast(copied ? "Direct poem link copied!" : link);
    });

    document.getElementById("reader-body").addEventListener("mouseup", () => setTimeout(handlePoemSelection, 10));
    document.getElementById("reader-body").addEventListener("touchend", () => setTimeout(handlePoemSelection, 40));

    document.getElementById("sel-share-link").addEventListener("click", async () => {
      if (!currentPoemId || !lastSelectedText) return;
      const link = buildShareUrl(currentPoemId, lastSelectedText);
      const copied = await copyToClipboard(link);
      hideSelectionToolbar();
      showToast(copied ? "Direct quote link copied! Anyone opening it sees this line highlighted." : link);
    });

    document.getElementById("sel-quote-card").addEventListener("click", () => {
      hideSelectionToolbar();
      openQuoteCardModal(lastSelectedText);
    });

    document.getElementById("sel-comment-quote").addEventListener("click", () => {
      hideSelectionToolbar();
      setPendingQuote(lastSelectedText);
      document.getElementById("comment-message").focus();
    });

    document.getElementById("share-favorite-stanza-btn").addEventListener("click", () => {
      openQuoteCardModal(lastSelectedText);
    });

    document.querySelectorAll("[data-close-qc]").forEach((el) => el.addEventListener("click", closeQuoteCardModal));

    document.getElementById("qc-text-input").addEventListener("input", (e) => {
      const poem = getAllPoems().find((p) => p.id === currentPoemId);
      if (poem) renderQuoteCardCanvas(poem, e.target.value);
    });

    document.getElementById("qc-copy-link-btn").addEventListener("click", async () => {
      if (!currentPoemId) return;
      const quote = document.getElementById("qc-text-input").value.trim();
      const link = buildShareUrl(currentPoemId, quote);
      const ok = await copyToClipboard(link);
      document.getElementById("qc-status").textContent = ok ? "Quote link copied to clipboard!" : link;
    });

    document.getElementById("qc-download-btn").addEventListener("click", () => {
      const canvas = document.getElementById("qc-canvas");
      const poem = getAllPoems().find((p) => p.id === currentPoemId);
      const a = document.createElement("a");
      a.download = `${poem ? poem.id : "quote"}-card.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      document.getElementById("qc-status").textContent = "PNG quote card downloaded.";
    });

    document.getElementById("qc-native-share-btn").addEventListener("click", async () => {
      const poem = getAllPoems().find((p) => p.id === currentPoemId);
      const quote = document.getElementById("qc-text-input").value.trim();
      if (navigator.share && poem) {
        try {
          await navigator.share({
            title: `${poem.title} — Quote`,
            text: `"${quote}" — ${poem.title}`,
            url: buildShareUrl(poem.id, quote)
          });
        } catch {
          // cancelled
        }
      }
    });

    document.getElementById("clear-comment-quote").addEventListener("click", () => setPendingQuote(""));

    document.getElementById("comment-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentPoemId) return;
      const poem = getAllPoems().find((p) => p.id === currentPoemId);
      if (!poem) return;

      const author = document.getElementById("comment-author").value.trim();
      const replyEmail = document.getElementById("comment-reply-email").value.trim();
      const message = document.getElementById("comment-message").value.trim();
      if (!author || !message) return;

      const submitBtn = document.getElementById("comment-submit-btn");
      const statusEl = document.getElementById("comment-delivery-status");
      submitBtn.disabled = true;
      statusEl.textContent = "Sending whisper to Privilege The Poet...";

      const entry = {
        author,
        replyEmail,
        quote: pendingQuotedLine,
        message,
        dateLabel: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
      };

      addCommentLocally(poem.id, entry);
      renderComments(poem.id);
      renderAnthology();

      const payload = {
        poemId: poem.id,
        poemTitle: poem.title,
        poemUrl: buildShareUrl(poem.id, pendingQuotedLine),
        quote: pendingQuotedLine,
        author,
        replyEmail,
        message
      };

      try {
        const result = await deliverCommentEmail(payload);
        statusEl.textContent = result.note;
        if (result.mode === "mailto" && result.mailtoUrl && getEmailConfig().ownerEmail !== "your-email@example.com") {
          window.location.href = result.mailtoUrl;
        }
      } catch {
        statusEl.textContent = "Whisper saved on this page.";
      } finally {
        submitBtn.disabled = false;
        document.getElementById("comment-message").value = "";
        setPendingQuote("");
      }
    });

    if (sharedPoem) {
      const found = getAllPoems().find((p) => p.id === sharedPoem);
      if (found) {
        const banner = document.getElementById("shared-link-banner");
        const bannerText = document.getElementById("shared-banner-text");
        banner.hidden = false;
        bannerText.textContent = sharedQuote
          ? `Opened shared stanza from "${found.title}".`
          : `Opened shared poem: "${found.title}".`;
        openPoemReader(found.id, sharedQuote);
      }
    }

    document.getElementById("dismiss-shared-banner").addEventListener("click", () => {
      document.getElementById("shared-link-banner").hidden = true;
      const clean = new URL(window.location.href);
      clean.searchParams.delete("poem");
      clean.searchParams.delete("quote");
      window.history.replaceState({}, "", clean.toString());
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const curtain = document.getElementById("intro-curtain");
        if (curtain && !curtain.hidden && !curtain.classList.contains("intro-exit") && !curtain.classList.contains("intro-skip-exit")) {
          hideIntroCurtain(false, true);
          return;
        }
        closeQuoteCardModal();
        closePoemReader();
        closeDrawer();
      }
    });

    if (window.EyelessMascot) {
      window.EyelessMascot.init();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
