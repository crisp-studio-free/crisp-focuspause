"use strict";
(() => {
  // free-src/core.ts
  var PAUSE_SECONDS = 10;
  function isHttpUrl(url) {
    try {
      const u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }
  function pauseEndsAt(startedAt) {
    return startedAt + PAUSE_SECONDS * 1e3;
  }
  function remainingPauseSeconds(now, startedAt) {
    return Math.max(0, Math.ceil((pauseEndsAt(startedAt) - now) / 1e3));
  }
  function ringProgress(now, startedAt) {
    const total = PAUSE_SECONDS * 1e3;
    return Math.max(0, Math.min(1, (pauseEndsAt(startedAt) - now) / total));
  }

  // free-src/store.ts
  var KEYS = {
    settings: "fpFree.settings.v1",
    stats: "fpFree.stats.v1",
    snoozes: "fpFree.snoozes.v1",
    ctx: "fpFree.pauseCtx.v1"
  };
  function area() {
    return globalThis.chrome.storage.local;
  }
  function getKey(key) {
    return new Promise((resolve) => {
      try {
        area().get([key], (items) => resolve(items ? items[key] : void 0));
      } catch {
        resolve(void 0);
      }
    });
  }

  // free-src/pause.ts
  var c = globalThis.chrome;
  var byId = (id) => document.getElementById(id);
  var RING_C = 2 * Math.PI * 86;
  var ctx = null;
  var tabId = null;
  var pauseEnd = 0;
  var busy = false;
  var lastStatus = "";
  function tick() {
    if (!ctx) return;
    const now = Date.now();
    const remaining = remainingPauseSeconds(now, ctx.startedAt);
    byId("ring-num").textContent = String(remaining);
    const ringEl = document.getElementById("ring-progress");
    if (ringEl) ringEl.style.strokeDashoffset = String(RING_C * (1 - ringProgress(now, ctx.startedAt)));
    const text = now < pauseEnd ? `Breathe for ${remaining} more second${remaining === 1 ? "" : "s"}` : "Pause complete. Choose deliberately.";
    if (text !== lastStatus) {
      byId("status").textContent = text;
      lastStatus = text;
    }
    byId("btn-continue").disabled = busy || now < pauseEnd;
    byId("btn-close").disabled = busy;
  }
  async function act(action) {
    if (busy || !ctx || tabId === null) return;
    if (action === "continue" && Date.now() < pauseEnd) return;
    busy = true;
    tick();
    const waitedSec = Math.max(0, Math.round((Date.now() - ctx.startedAt) / 1e3));
    const reason = byId("reason").value.trim().slice(0, 200);
    void reason;
    let res = null;
    try {
      res = await c.runtime.sendMessage({ type: "fp:pause-action", action, tabId, waitedSec });
    } catch {
      res = null;
    }
    if (res && res.ok === false) {
      busy = false;
      lastStatus = "";
      byId("status").textContent = "Something went wrong \u2014 try again.";
      tick();
      return;
    }
    byId("status").textContent = action === "close" ? "Closing this tab\u2026" : `Opening ${ctx.matchedHost} for 5 minutes\u2026`;
  }
  async function boot() {
    try {
      const tab = await c.tabs.getCurrent();
      tabId = tab && typeof tab.id === "number" ? tab.id : null;
    } catch {
      tabId = null;
    }
    const map = await getKey(KEYS.ctx) ?? {};
    ctx = tabId !== null ? map[String(tabId)] ?? null : null;
    if (!ctx || !isHttpUrl(ctx.target)) {
      byId("app").dataset.state = "empty";
      byId("pause-view").hidden = true;
      byId("empty-view").hidden = false;
      return;
    }
    byId("pause-view").hidden = false;
    byId("empty-view").hidden = true;
    byId("host").textContent = ctx.matchedHost || ctx.host;
    byId("app").dataset.state = "paused";
    pauseEnd = pauseEndsAt(ctx.startedAt);
    const progress = document.getElementById("ring-progress");
    progress.style.strokeDasharray = String(RING_C);
    tick();
    window.setInterval(tick, 250);
    byId("btn-close").addEventListener("click", () => void act("close"));
    byId("btn-continue").addEventListener("click", () => void act("continue"));
    byId("reason").addEventListener("keydown", (e) => {
      if (e.key === "Enter") e.preventDefault();
    });
  }
  void boot();
})();
