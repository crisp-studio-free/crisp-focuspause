"use strict";
(() => {
  // free-src/core.ts
  var MAX_SITES = 3;
  var SNOOZE_MINUTES = 5;
  function defaultSettings() {
    return { enabled: true, sites: [] };
  }
  function emptyStats() {
    return { days: {} };
  }
  var idCounter = 0;
  function newId() {
    idCounter = (idCounter + 1) % 1e6;
    const rnd = Math.random().toString(36).slice(2, 8);
    return `s-${Date.now().toString(36)}${idCounter.toString(36)}-${rnd}`;
  }
  var HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;
  function normalizeHost(raw) {
    let s = String(raw ?? "").trim().toLowerCase();
    if (!s) return null;
    if (s.includes("://")) {
      try {
        const u = new URL(s);
        if (u.protocol !== "http:" && u.protocol !== "https:") return null;
        s = u.hostname;
      } catch {
        return null;
      }
    } else {
      s = s.split("/")[0].split("?")[0].split("#")[0].split(":")[0];
    }
    s = s.replace(/\.+$/, "").replace(/^www\./, "");
    if (!HOST_RE.test(s)) return null;
    return s;
  }
  function stripWww(host) {
    return String(host ?? "").toLowerCase().replace(/\.+$/, "").replace(/^www\./, "");
  }
  function hostMatches(host, ruleHost) {
    const h = stripWww(host);
    const r = stripWww(ruleHost);
    if (!h || !r) return false;
    return h === r || h.endsWith("." + r);
  }
  function isHttpUrl(url) {
    try {
      const u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }
  function urlHost(url) {
    try {
      const u = new URL(url);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      return stripWww(u.hostname);
    } catch {
      return null;
    }
  }
  function matchSite(url, sites) {
    const host = urlHost(url);
    if (!host) return null;
    for (const site of sites) {
      if (hostMatches(host, site.host)) return { ruleHost: site.host, matchedHost: host };
    }
    return null;
  }
  function pruneSnoozes(snoozes, now) {
    const out = {};
    if (!snoozes || typeof snoozes !== "object") return out;
    for (const [k, v] of Object.entries(snoozes)) {
      if (typeof v === "number" && Number.isFinite(v) && v > now) out[k] = v;
    }
    return out;
  }
  function shouldPause(url, settings, snoozes, now) {
    if (!settings.enabled) return { pause: false, reason: "disabled" };
    if (!isHttpUrl(url)) return { pause: false, reason: "not_http" };
    const m = matchSite(url, settings.sites.slice(0, MAX_SITES));
    if (!m) return { pause: false, reason: "no_match" };
    const until = snoozes[m.ruleHost];
    if (typeof until === "number" && until > now) return { pause: false, reason: "snoozed", ruleHost: m.ruleHost, matchedHost: m.matchedHost };
    return { pause: true, reason: "ok", ruleHost: m.ruleHost, matchedHost: m.matchedHost };
  }
  function normalizeSettings(input) {
    const out = defaultSettings();
    if (!input || typeof input !== "object") return out;
    const raw = input;
    out.enabled = raw.enabled !== false;
    if (Array.isArray(raw.sites)) {
      const seen = /* @__PURE__ */ new Set();
      for (const item of raw.sites) {
        if (!item || typeof item !== "object") continue;
        const rec = item;
        const host = normalizeHost(String(rec.host ?? ""));
        if (!host || seen.has(host) || out.sites.length >= MAX_SITES) continue;
        seen.add(host);
        out.sites.push({
          id: typeof rec.id === "string" && rec.id ? rec.id : "s-" + host,
          host,
          addedAt: typeof rec.addedAt === "number" && Number.isFinite(rec.addedAt) ? rec.addedAt : 0
        });
      }
    }
    return out;
  }
  function normalizeStats(input) {
    const out = emptyStats();
    if (!input || typeof input !== "object") return out;
    const days = input.days;
    if (!days || typeof days !== "object") return out;
    for (const [key, value] of Object.entries(days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) out.days[key] = Math.round(n);
    }
    return out;
  }
  function dateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function recordPause(stats, ts) {
    const key = dateKey(ts);
    stats.days[key] = (stats.days[key] ?? 0) + 1;
    return stats;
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
  function setKey(key, value) {
    return new Promise((resolve, reject) => {
      try {
        area().set({ [key]: value }, () => resolve());
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }
  async function loadCtx(tabId) {
    const map = await getKey(KEYS.ctx) ?? {};
    return map[String(tabId)] ?? null;
  }
  async function saveCtx(tabId, ctx) {
    const map = await getKey(KEYS.ctx) ?? {};
    map[String(tabId)] = ctx;
    await setKey(KEYS.ctx, map);
  }
  async function clearCtx(tabId) {
    const map = await getKey(KEYS.ctx) ?? {};
    if (map[String(tabId)]) {
      delete map[String(tabId)];
      await setKey(KEYS.ctx, map);
    }
  }

  // free-src/background.ts
  var SWEEP_ALARM = "fpFree-snooze-sweep";
  var GUARD_MS = 3e3;
  function api() {
    return globalThis.chrome;
  }
  var redirecting = /* @__PURE__ */ new Map();
  async function loadState(now) {
    const [rawSettings, rawSnoozes] = await Promise.all([getKey(KEYS.settings), getKey(KEYS.snoozes)]);
    return { settings: normalizeSettings(rawSettings), snoozes: pruneSnoozes(rawSnoozes, now) };
  }
  async function handleTab(tabId, url, now = Date.now()) {
    if (!Number.isFinite(tabId) || !url || !isHttpUrl(url)) return false;
    const prev = redirecting.get(tabId);
    if (prev !== void 0 && now - prev < GUARD_MS && now - prev >= 0) return false;
    redirecting.set(tabId, now);
    try {
      const { settings, snoozes } = await loadState(now);
      const d = shouldPause(url, settings, snoozes, now);
      if (!d.pause || !d.ruleHost || !d.matchedHost) {
        redirecting.delete(tabId);
        return false;
      }
      const ctx = {
        id: newId(),
        tabId,
        host: d.ruleHost,
        matchedHost: d.matchedHost,
        target: url,
        startedAt: now
      };
      await saveCtx(tabId, ctx);
      const stats = normalizeStats(await getKey(KEYS.stats));
      recordPause(stats, now);
      await setKey(KEYS.stats, stats);
      await api().tabs.update(tabId, { url: api().runtime.getURL("pause.html") });
      return true;
    } catch {
      redirecting.delete(tabId);
      return false;
    }
  }
  async function handlePauseAction(msg, now = Date.now()) {
    void msg.waitedSec;
    const tabId = Number(msg?.tabId);
    const action = msg?.action === "close" ? "close" : msg?.action === "continue" ? "continue" : null;
    if (!Number.isFinite(tabId) || !action) return { ok: false, error: "bad_request" };
    const ctx = await loadCtx(tabId);
    if (!ctx) return { ok: false, error: "no_ctx" };
    if (action === "continue") {
      const snoozes = pruneSnoozes(await getKey(KEYS.snoozes) ?? {}, now);
      const until = now + SNOOZE_MINUTES * 6e4;
      snoozes[ctx.host] = until;
      await setKey(KEYS.snoozes, snoozes);
      await clearCtx(tabId);
      await armSweep(snoozes, now);
      redirecting.delete(tabId);
      if (isHttpUrl(ctx.target)) {
        try {
          await api().tabs.update(tabId, { url: ctx.target });
        } catch {
        }
      }
      return { ok: true, until };
    }
    await clearCtx(tabId);
    redirecting.delete(tabId);
    try {
      await api().tabs.remove(tabId);
    } catch {
    }
    return { ok: true };
  }
  async function armSweep(snoozes, now) {
    const c = api();
    if (!c?.alarms) return;
    const active = Object.values(snoozes).some((v) => typeof v === "number" && v > now);
    try {
      if (active) await c.alarms.create(SWEEP_ALARM, { periodInMinutes: 1 });
      else await c.alarms.clear(SWEEP_ALARM);
    } catch {
    }
  }
  async function sweep(now = Date.now()) {
    const snoozes = pruneSnoozes(await getKey(KEYS.snoozes) ?? {}, now);
    await setKey(KEYS.snoozes, snoozes);
    let tabs = [];
    try {
      tabs = await api().tabs.query({});
    } catch {
      tabs = [];
    }
    let paused = 0;
    for (const t of tabs) {
      if (!t || typeof t.id !== "number" || typeof t.url !== "string" || !isHttpUrl(t.url)) continue;
      redirecting.delete(t.id);
      if (await handleTab(t.id, t.url, now)) paused++;
    }
    await armSweep(snoozes, now);
    return paused;
  }
  async function handleAlarm(alarm, now = Date.now()) {
    if (alarm?.name !== SWEEP_ALARM) return 0;
    return sweep(now);
  }
  async function ensureDefaults() {
    if (await getKey(KEYS.settings) === void 0) await setKey(KEYS.settings, normalizeSettings(void 0));
    if (await getKey(KEYS.stats) === void 0) await setKey(KEYS.stats, normalizeStats(void 0));
  }
  function registerListeners() {
    const c = api();
    c.runtime.onInstalled.addListener(() => {
      void ensureDefaults();
    });
    c.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      const url = changeInfo?.url ?? (changeInfo?.status === "loading" || changeInfo?.status === "complete" ? tab?.url : void 0);
      if (typeof url === "string") void handleTab(tabId, url);
    });
    c.tabs.onActivated.addListener((info) => {
      void (async () => {
        try {
          const tab = await c.tabs.get(info.tabId);
          if (tab?.url) void handleTab(info.tabId, tab.url);
        } catch {
        }
      })();
    });
    c.tabs.onRemoved.addListener((tabId) => {
      void clearCtx(tabId);
    });
    c.alarms.onAlarm.addListener((alarm) => {
      void handleAlarm(alarm);
    });
    c.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === "fp:pause-action") {
        handlePauseAction(msg).then(sendResponse).catch((e) => sendResponse({ ok: false, error: String(e) }));
        return true;
      }
      if (msg && msg.type === "fp:recheck") {
        handleTab(Number(msg.tabId), typeof msg.url === "string" ? msg.url : void 0).then((paused) => sendResponse({ ok: true, paused })).catch(() => sendResponse({ ok: false }));
        return true;
      }
      return void 0;
    });
  }
  var hasChrome = typeof globalThis.chrome !== "undefined" && globalThis.chrome?.tabs?.onUpdated !== void 0;
  if (hasChrome) registerListeners();
})();
