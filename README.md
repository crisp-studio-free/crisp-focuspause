# Crisp FocusPause — Free edition

![Crisp FocusPause — pause before the tab opens](assets/card.png)

**A calm, local-first Chrome MV3 extension that pauses distracting sites before they load — a countdown ring, a short question, and two choices: Close this tab or Continue for 5 minutes.**

This repository is the **Free edition** of Crisp FocusPause v1.0.0: pause up to **3 sites** with a fixed **10-second pause screen**, a 5-minute Continue budget and a simple daily pause counter. Everything stays in `chrome.storage.local` on your device — no account, no tracking, **no network requests of any kind**, and **no Pro code or license stubs** in this repository.

- **Interactive demo (single static file, offline):** https://crisp-studio-hub.pages.dev/crisp-focuspause/demo/
- **Product page:** https://crisp-studio-hub.pages.dev/p/crisp-focuspause/
- **Pro — US$19 one-time, lifetime, 5 devices per key:** [buy on Polar](https://buy.polar.sh/polar_cl_szUvS3A9lCOjD5nlsSEeakLlj62rAO4eJdIDM0YezDX) or [buy on Gumroad](https://8563461999652.gumroad.com/l/crisp-focuspause)

![Crisp FocusPause pause screen](assets/pause-screen.png)

## What's in this repository

| Path | What it is |
| --- | --- |
| `free/extension/` | The Free Chrome MV3 extension — load unpacked (see below) |
| `free/README.md` | The Free edition's own notes (install, permissions, limits) |
| `free/LICENSE` | The Free edition's package license text (the repository-wide Free license is the root `LICENSE`) |
| `assets/` | Card image, pause-screen screenshot and the demo screenshot |

The Free extension has no build step. `manifest.json`, `background.js`, `popup.*`, `pause.*` and the icons are ready to load.

## Install (Load unpacked) — Chrome, Edge, Brave, Arc

1. Download this repository (Code → Download ZIP) and unzip it.
2. Open the extensions page: `chrome://extensions` (or `edge://extensions`, `brave://extensions`, `arc://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the **`free/extension/`** folder (the one with `manifest.json` inside).
5. Pin **Crisp FocusPause Free** to the toolbar, click the icon, add a site such as `youtube.com`, and try opening it.

## What happens when you open a distracting site

1. **Interrupt** — the service worker sees the tab heading to a site on your list and sends it to the pause screen before the site loads.
2. **Breathe** — a countdown ring drains over the fixed 10 seconds while a one-line question is shown: *"What are you here for?"*
3. **Choose** — **Close this tab** is always available. **Continue for 5 minutes** unlocks when the countdown ends; after 5 minutes FocusPause pauses you again.

Subdomains are covered: adding `youtube.com` also pauses `m.youtube.com`.

## Permissions — and why each one is needed

| Permission | Why |
| --- | --- |
| `storage` | Saves your 3 sites, the on/off switch and your daily pause count in `chrome.storage.local` on this device. |
| `tabs` | Reads the URL of a tab that is navigating so FocusPause can tell whether it matches your list, and sends that tab to the pause screen / closes it / returns it to the site. No page content is ever read. |
| `alarms` | A 1-minute alarm while the 5-minute allowance is running, so the site is paused again when the budget is up. |

**No host permissions. No content scripts. No remotely hosted code. No analytics. No outbound requests at all.**

## Free edition vs Pro — US$19 one-time

| | Free edition (this repository) | Pro — US$19 one-time |
| --- | --- | --- |
| Sites | **3** | **Unlimited** |
| Pause screen | Fixed **10 s** | **5–60 s** + breathing ring |
| Prompt | Fixed question | Your own prompt + last-note reminder (24 h) |
| Time budget | 5 minutes | **1 / 3 / 5 / 10 minutes** |
| Smart categories (Social · Video · News · Shopping) | — | ✅ |
| Focus schedules (e.g. Mon–Fri 9:00–18:00, overnight) | — | ✅ |
| Strict mode (cooldown 0–120 s before Continue unlocks) | — | ✅ |
| Weekly stats dashboard + "time reclaimed" estimate | Simple daily pause counter | ✅ |
| JSON backup / restore (never includes the license key) | — | ✅ |
| License | Free | Lifetime key (`CFPS-…`), 5 devices per key |

**Not in this repository:** the Pro `extension/` build, smart categories, schedules, strict mode, the stats dashboard, JSON backup, the license client and the tests. Those ship only with the Pro purchase as `crisp-focuspause-1.0.0.zip`.

![Crisp FocusPause interactive demo](assets/demo.png)

## Privacy

- Your 3 sites and daily count are stored only in `chrome.storage.local` on this device. Nothing is sent anywhere.
- No analytics, no telemetry, no remote code. The Free edition makes no outbound requests.

## Limits (honest notes)

- **Not on the Chrome Web Store** — install with *Load unpacked*.
- **Re-pause granularity** — Chrome alarms fire at most once a minute, so a site you continued on can stay open up to about a minute past its 5-minute budget before the pause screen returns (it is also re-checked when you switch back to the tab).
- **History entry** — during a pause the tab's URL is `chrome-extension://<extension-id>/pause.html`; the address bar shows that until you close the tab or continue.
- **Chromium only** — Chrome, Edge, Brave, Arc (MV3). Firefox is not targeted.

## Verification (v1.0.0)

- Node tests — **74 / 74** (rules, schedule windows, snooze expiry, stats, backup, license mock, background worker, Free core and isolation)
- `verify.mjs` — **256 / 256** (project) · **245 / 245** (Polar ZIP) · **247 / 247** (Gumroad ZIP)
- Playwright — **50 / 50** on the demo page · **143 / 143** on the extension pages with a mocked `chrome.*` API (including the Free edition: 3-site limit, fixed 10 s, no Pro UI)

**Not verified:** a real checkout → `CFPS-…` key → activation round trip with Polar servers (mock-tested only), and a live Chrome E2E that loads the unpacked extension and pauses a real tab (extension pages were tested in Playwright with a mocked `chrome.*`, and the rule / worker / alarm logic in Node).

## License

The Free edition files (`free/`) may be used, modified and distributed unmodified with attribution — see `LICENSE`. Pro features require a Pro license key.

## Links

- Interactive demo: https://crisp-studio-hub.pages.dev/crisp-focuspause/demo/
- Product page: https://crisp-studio-hub.pages.dev/p/crisp-focuspause/
- Store: https://crisp-studio-hub.pages.dev/
- Pro checkout (US$19 one-time): https://buy.polar.sh/polar_cl_szUvS3A9lCOjD5nlsSEeakLlj62rAO4eJdIDM0YezDX
- Gumroad ($19 unlocked Pro): https://8563461999652.gumroad.com/l/crisp-focuspause
- Support: a27685608@gmail.com

Not affiliated with or endorsed by Google, Chrome, Microsoft Edge, Brave, Arc, or any website it helps you pause.
