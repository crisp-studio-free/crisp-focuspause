"use strict";
(() => {
  // free-src/core.ts
  var MAX_SITES = 3;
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
  function todayPauses(stats2, now) {
    return stats2.days[dateKey(now)] ?? 0;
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
  async function loadSettings() {
    return normalizeSettings(await getKey(KEYS.settings));
  }
  async function saveSettings(settings2) {
    await setKey(KEYS.settings, normalizeSettings(settings2));
  }
  async function loadStats() {
    return normalizeStats(await getKey(KEYS.stats));
  }

  // free-src/popup.ts
  var c = globalThis.chrome;
  var byId = (id) => document.getElementById(id);
  var settings;
  var stats;
  function setMsg(text, error = false) {
    const el = byId("add-msg");
    el.textContent = text;
    el.classList.toggle("error", error);
  }
  function renderToday() {
    byId("today-pauses").textContent = String(todayPauses(stats, Date.now()));
  }
  function renderSites() {
    byId("site-count").textContent = `${settings.sites.length} of ${MAX_SITES}`;
    const list = byId("site-list");
    list.textContent = "";
    for (const site of settings.sites) {
      const li = document.createElement("li");
      const host = document.createElement("span");
      host.className = "host";
      host.textContent = site.host;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "rm";
      rm.setAttribute("aria-label", `Remove ${site.host}`);
      rm.textContent = "\xD7";
      rm.addEventListener("click", () => void removeSite(site.id));
      li.appendChild(host);
      li.appendChild(rm);
      list.appendChild(li);
    }
    byId("site-empty").hidden = settings.sites.length > 0;
  }
  async function addSite(raw) {
    const host = normalizeHost(raw);
    if (!host) {
      setMsg("Enter a domain like youtube.com", true);
      return false;
    }
    if (settings.sites.some((s) => s.host === host)) {
      setMsg(`${host} is already on the list.`);
      return false;
    }
    if (settings.sites.length >= MAX_SITES) {
      setMsg(`The free edition pauses up to ${MAX_SITES} sites. Remove one to add another.`, true);
      return false;
    }
    settings.sites.push({ id: newId(), host, addedAt: Date.now() });
    await saveSettings(settings);
    renderSites();
    setMsg(`Added ${host}.`);
    return true;
  }
  async function removeSite(id) {
    settings.sites = settings.sites.filter((s) => s.id !== id);
    await saveSettings(settings);
    renderSites();
    setMsg("");
  }
  async function boot() {
    settings = await loadSettings();
    stats = await loadStats();
    const enabled = byId("enabled");
    enabled.checked = settings.enabled;
    byId("enabled-label").textContent = settings.enabled ? "on" : "off";
    enabled.addEventListener("change", async () => {
      settings.enabled = enabled.checked;
      byId("enabled-label").textContent = settings.enabled ? "on" : "off";
      await saveSettings(settings);
    });
    byId("add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = byId("site-input");
      const value = input.value;
      void addSite(value).then((ok) => {
        if (ok) input.value = "";
      });
    });
    renderToday();
    renderSites();
    globalThis.__fpFreeState = () => ({ settings, stats, todayKey: dateKey(Date.now()) });
    void c;
  }
  void boot();
})();
