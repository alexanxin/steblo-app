# Steblo

A family tree that lives on each relative's phone. Build your part, then combine trees face to face by QR code. No server, no accounts.

Steblo is an installable web app (a PWA). It works offline once it has been opened. The tree is stored on the phone only.

## Install

Open the web page (`steblo.lll.mk`) on your phone; the page has an Install button. The app itself lives at `/app/`.

- **iPhone (Safari):** Share, then Add to Home Screen. Install first; on iPhone the installed app keeps its data apart from the browser tab.
- **Android (Chrome):** menu, then Install app.

Open it once online, close it, and open it again: from then on it starts without internet.

## Updates

When a new version is ready, the app shows "A new version is ready" with **Update**. Tap it and the app reloads. **Settings → About** shows the version and has **Check for updates**.

## How sync works

1. Meet a relative. On both phones choose **Sync with a relative**.
2. One phone shows a series of QR codes and the other scans them, then the roles swap. Nothing goes over the internet.
3. Compare the four letters on both screens.
4. The first time, the app asks you to pick the one person both trees share, then asks about uncertain matches one at a time.

Each phone keeps a full history of changes. A change a relative made reaches you through any relative you both sync with. The codes are encrypted so someone filming them learns nothing.

## Privacy

- No server and no accounts. The app makes no network requests except loading itself (a test enforces this), and one more: a bug report you choose to send from **Settings → Report a bug** or the landing page. The form shows the exact text first. It holds what you typed plus the version, phone, browser, language and screen, and never any tree data (`tests/report.test.js`).
- Your tree stays on your phone. Backups and GEDCOM files are files you choose to save; anyone with the file can read it.
- The code and tests contain invented people only.

## Limits

- Sync is face to face; there is no cloud copy. Save a backup now and then (**Settings → Backup**).
- A phone may clear its data if it runs low on space; installing the app and keeping a backup protects you.
- Photos and sources are not kept. GEDCOM import and export cover names, dates, places, notes and families.
- Languages: English and Macedonian.

## Developing

See `CONTRIBUTING.md`. Design: `docs/specs/`. Terms: `GLOSSARY.md`.

MIT licence.
