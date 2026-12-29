# Crisp FocusPause Free v1.0.0

A calm, local-first Chrome MV3 extension that pauses **up to 3 distracting sites** with a fixed **10-second pause screen**: a countdown ring, a short question, and two choices — **Close this tab** or **Continue for 5 minutes** (then it pauses you again).

Everything stays in `chrome.storage.local` on this device. No account, no tracking, no network requests.

## Install (Load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`, `arc://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension/` folder inside this `free/` directory.
4. Pin **Crisp FocusPause Free**, click the icon, add a site such as `youtube.com`, and open it.

## What the Free edition does

- Pause up to **3 sites** (subdomains covered: `youtube.com` also pauses `m.youtube.com`).
- Fixed **10-second** pause screen with a countdown ring and a fixed question, “What are you here for?”
- **Close this tab** (always available) or **Continue for 5 minutes**, after which the site is paused again.
- A simple **daily pause counter** in the popup.
- Master on/off switch.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Saves your 3 sites, the on/off switch and your daily pause count on this device. |
| `tabs` | Reads the URL of a tab that is navigating, sends it to the pause screen, and returns or closes the tab. No page content is read. |
| `alarms` | A 1-minute alarm while a 5-minute allowance is running, so the site is paused again when it ends. |

No host permissions. No content scripts. No outbound requests of any kind.

## Privacy

Your sites and daily count are stored only in `chrome.storage.local` on this device. Nothing is sent anywhere. No analytics, no telemetry, no remote code.

## Limits

- Not on the Chrome Web Store — install with Load unpacked.
- Re-pause granularity is about one minute (Chrome alarms minimum), and it is also re-checked when you switch back to the tab.
- Chromium browsers only (Chrome, Edge, Brave, Arc).

## License

See `LICENSE` in this folder. The Free edition files may be shared unmodified with attribution.
