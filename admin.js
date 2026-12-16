/**
 * THIS IS POETRY — Private Admin Studio
 * --------------------------------------
 * Separate author-only access point for:
 * - Publishing / removing poems & downloading updated poems.js
 * - Configuring comment-to-email routing & private keys (never shown on visitor site)
 * - Updating the admin passcode SHA-256 hash
 */
(function () {
  const CUSTOM_POEMS_KEY = "ptp_custom_poems_v1";
  const EMAIL_CFG_KEY = "ptp_email_config_v1";
  const ADMIN_SESSION_KEY = "ptp_admin_unlocked_v1";
  const ADMIN_HASH_OVERRIDE_KEY = "ptp_admin_hash_override_v1";

  const PILLAR_META = {
    phantom: { numeral: "I", label: "I. PHANTOM" },
    release: { numeral: "II", label: "II. RELEASE" },
    thought: { numeral: "III", label: "III. THOUGHT" }
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  // Pure-JS SHA-256 fallback so passcode check works identically on both file:// and https://
  function sha256Hex(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;

    let hash = (sha256Hex.h = sha256Hex.h || []);
    let k = (sha256Hex.k = sha256Hex.k || []);
    let primeCounter = k.length;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return "";
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);

      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? 0 : "") + b.toString(16);
      }
    }
    return result;
  }

  async function hashPasscode(text) {
    const utf8 = unescape(encodeURIComponent(text));
    return sha256Hex(utf8);
  }

  function getActivePasscodeHash() {
    return (
      localStorage.getItem(ADMIN_HASH_OVERRIDE_KEY) ||
      (window.ANTHOLOGY_CONFIG && window.ANTHOLOGY_CONFIG.adminPasscodeHash) ||
      ""
    );
  }

  function getAllPoems() {
    const custom = readJson(CUSTOM_POEMS_KEY, []).map((p) => ({ ...p, isCustom: true }));
    const initial = (window.INITIAL_POEMS || []).map((p) => ({ ...p, isCustom: false }));
    return [...custom, ...initial];
  }

  function slugify(text) {
    const base = String(text || "poem")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return `${base || "poem"}-${Date.now().toString(36).slice(-4)}`;
  }

  function estimateReadingTime(body) {
    const words = String(body || "").trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 130));
    return `${mins} min read`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function downloadTextFile(filename, text, mime = "text/plain") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderPoemList() {
    const container = document.getElementById("admin-poem-list");
    if (!container) return;

    const poems = getAllPoems();
    container.innerHTML = poems
      .map((p) => {
        const meta = PILLAR_META[p.pillar] || PILLAR_META.phantom;
        return `
          <div class="admin-poem-row">
            <div>
              <div style="font-family:var(--font-serif); font-size:1.2rem; font-weight:700;">
                ${escapeHtml(p.title)}
              </div>
              <div class="mono-caption" style="margin:2px 0 0;">
                <span class="badge-tag">${escapeHtml(meta.label)}</span>
                &nbsp; ${escapeHtml(p.date || "")}
                ${p.isCustom ? "&nbsp; · <strong>Local Draft</strong>" : "&nbsp; · Built-in"}
              </div>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
              <a class="ghost-btn small" style="text-decoration:none;" href="index.html?poem=${encodeURIComponent(p.id)}" target="_blank">View</a>
              ${
                p.isCustom
                  ? `<button type="button" class="ghost-btn small" data-del-poem="${escapeHtml(p.id)}">Delete</button>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-del-poem]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-poem");
        const next = readJson(CUSTOM_POEMS_KEY, []).filter((x) => x.id !== id);
        writeJson(CUSTOM_POEMS_KEY, next);
        renderPoemList();
      });
    });
  }

  function syncEmailFields() {
    const base = window.ANTHOLOGY_CONFIG || {};
    const override = readJson(EMAIL_CFG_KEY, {});
    const provider = override.deliveryProvider || base.deliveryProvider || "formsubmit";
    const ownerEmail = override.ownerEmail || base.ownerEmail || "";
    const web3formsKey = override.web3formsKey || base.web3formsKey || "";
    const serverlessEndpoint = override.serverlessEndpoint || base.serverlessEndpoint || "/api/comment";

    document.getElementById("adm-provider").value = provider;
    document.getElementById("adm-owner-email").value = ownerEmail === "your-email@example.com" ? "" : ownerEmail;
    document.getElementById("adm-web3forms-key").value = web3formsKey;
    document.getElementById("adm-serverless-endpoint").value = serverlessEndpoint;

    toggleProviderFields(provider);
  }

  function toggleProviderFields(provider) {
    document.getElementById("adm-email-wrap").hidden = provider === "serverless";
    document.getElementById("adm-web3forms-wrap").hidden = provider !== "web3forms";
    document.getElementById("adm-serverless-wrap").hidden = provider !== "serverless";
  }

  function buildConfigJsContent() {
    const base = window.ANTHOLOGY_CONFIG || {};
    const override = readJson(EMAIL_CFG_KEY, {});
    const merged = {
      siteTitle: base.siteTitle || "THIS IS POETRY — Literary Escape",
      authorName: base.authorName || "Kweku",
      deliveryProvider: override.deliveryProvider || base.deliveryProvider || "formsubmit",
      ownerEmail: override.ownerEmail || base.ownerEmail || "your-email@example.com",
      web3formsKey: override.web3formsKey || base.web3formsKey || "",
      serverlessEndpoint: override.serverlessEndpoint || base.serverlessEndpoint || "/api/comment",
      adminPasscodeHash: getActivePasscodeHash(),
      mascotIntervalMs: base.mascotIntervalMs || 10 * 60 * 1000,
      mascotFirstVisitDelayMs: base.mascotFirstVisitDelayMs || 6500
    };

    return `/**
 * Anthology Runtime Configuration
 * Generated by Admin Studio
 */
window.ANTHOLOGY_CONFIG = ${JSON.stringify(merged, null, 2)};\n`;
  }

  function unlockWorkspace() {
    document.getElementById("admin-gate").hidden = true;
    document.getElementById("admin-workspace").hidden = false;
    document.getElementById("admin-logout-btn").hidden = false;
    renderPoemList();
    syncEmailFields();
  }

  function lockWorkspace() {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    document.getElementById("admin-gate").hidden = false;
    document.getElementById("admin-workspace").hidden = true;
    document.getElementById("admin-logout-btn").hidden = true;
    document.getElementById("admin-passcode-input").value = "";
  }

  function init() {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
      unlockWorkspace();
    }

    document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("admin-passcode-input").value;
      const status = document.getElementById("admin-login-status");
      const enteredHash = await hashPasscode(input);
      if (enteredHash === getActivePasscodeHash()) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
        status.textContent = "";
        unlockWorkspace();
      } else {
        status.textContent = "Incorrect passcode.";
      }
    });

    document.getElementById("admin-logout-btn").addEventListener("click", lockWorkspace);

    document.getElementById("admin-composer-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("comp-title").value.trim();
      const pillar = document.getElementById("comp-pillar").value;
      const epigraph = document.getElementById("comp-epigraph").value.trim();
      const body = document.getElementById("comp-body").value.trim();
      const authorNote = document.getElementById("comp-note").value.trim();
      if (!title || !body) return;

      const meta = PILLAR_META[pillar] || PILLAR_META.phantom;
      const newPoem = {
        id: slugify(title),
        title,
        pillar,
        numeral: meta.numeral,
        date: new Date().toISOString().slice(0, 10),
        readingTime: estimateReadingTime(body),
        epigraph,
        authorNote,
        copyright: "© Privilege The Poet.",
        body
      };

      const existing = readJson(CUSTOM_POEMS_KEY, []);
      writeJson(CUSTOM_POEMS_KEY, [newPoem, ...existing]);
      e.target.reset();
      document.getElementById("admin-publish-status").textContent = `Published "${title}"!`;
      renderPoemList();
    });

    document.getElementById("download-poems-js-btn").addEventListener("click", () => {
      const clean = getAllPoems().map(({ isCustom, ...rest }) => ({
        ...rest,
        copyright: rest.copyright || "© Privilege The Poet."
      }));
      const output = `/**\n * Personal Poetry Anthology Catalog\n * Generated by Admin Studio\n */\nwindow.INITIAL_POEMS = ${JSON.stringify(clean, null, 2)};\n`;
      downloadTextFile("poems.js", output, "application/javascript");
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const clean = getAllPoems().map(({ isCustom, ...rest }) => ({
        ...rest,
        copyright: rest.copyright || "© Privilege The Poet."
      }));
      downloadTextFile("anthology-backup.json", JSON.stringify(clean, null, 2), "application/json");
    });

    const providerEl = document.getElementById("adm-provider");
    providerEl.addEventListener("change", () => toggleProviderFields(providerEl.value));

    document.getElementById("admin-email-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const next = {
        deliveryProvider: providerEl.value,
        ownerEmail: document.getElementById("adm-owner-email").value.trim() || "your-email@example.com",
        web3formsKey: document.getElementById("adm-web3forms-key").value.trim(),
        serverlessEndpoint: document.getElementById("adm-serverless-endpoint").value.trim() || "/api/comment"
      };
      writeJson(EMAIL_CFG_KEY, next);
      document.getElementById("adm-email-status").textContent = "Saved locally. Download config.js when deploying.";
    });

    document.getElementById("download-config-js-btn").addEventListener("click", () => {
      downloadTextFile("config.js", buildConfigJsContent(), "application/javascript");
      document.getElementById("adm-email-status").textContent = "Downloaded config.js.";
    });

    document.getElementById("admin-passcode-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = document.getElementById("adm-new-passcode").value;
      if (pw.length < 6) return;
      const newHash = await hashPasscode(pw);
      localStorage.setItem(ADMIN_HASH_OVERRIDE_KEY, newHash);
      e.target.reset();
      document.getElementById("adm-pass-status").textContent =
        "Passcode updated! Click 'Download config.js' above to keep it permanent.";
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
