# Daylight Personal Assistant

A phone-first installable web app preview for Android. The preview runs in your browser and does not need an app-store install.

## In this preview

- Daily task list with local browser storage
- Meeting notes and a simple extractive follow-up summary
- Wellbeing check-in and editable care reminders
- Kids-video idea board and publishing checklist
- Manual stock and mutual-fund holding tracker
- Google connection setup screen and privacy notes
- Installable PWA shell when served from HTTPS

## Not connected yet

This preview does not connect to Gmail, Google Drive, Calendar, Meet, YouTube, a broker, or market data. It does not record meetings, send email, publish videos, or trade. Google OAuth, backend services, reminder notifications, live portfolio data, and a production security review are later implementation steps.

## Publish with GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the repository root to GitHub Pages whenever `main` changes.

1. In the repository, open **Settings > Pages** and set **Build and deployment > Source** to **GitHub Actions** if GitHub has not selected it automatically.
2. Open **Actions** and wait for **Deploy Daylight to GitHub Pages** to finish.
3. Open the deployed address in Chrome on Android, tap **⋮ > Install app**, and follow the prompts.

The app stores preview entries in that browser’s local storage without encryption. Anyone with access to the same browser profile may be able to read them. Do not enter passwords, Google credentials, account numbers, confidential meeting transcripts, or other highly sensitive information.

## Security limits

The app uses a restrictive Content Security Policy, escapes user-provided text before display, and keeps the offline cache limited to this app’s own files. These measures reduce common browser-side risks; they cannot guarantee that a public website is free from attacks or leaks. GitHub Pages does not let this repository set HTTP response security headers, so protections such as frame-embedding restrictions and strict transport/security headers require a host or proxy that supports custom headers. For sensitive data or account integrations, move to a reviewed backend with encrypted storage, authentication, access controls, audit logging, and tested backups before connecting personal accounts.

## Project files

- `index.html` — screens and layout structure
- `styles.css` — responsive visual design
- `app.js` — local preview interactions and storage
- `manifest.webmanifest`, `icon.svg`, `sw.js` — installable app metadata and offline shell
- `.github/workflows/pages.yml` — publishes this static app to GitHub Pages

## Suggested build sequence

1. Choose account and data boundaries, then implement Google sign-in with the minimum Gmail, Drive, Calendar, and Meet scopes needed.
2. Add read-only inbox and Drive organization suggestions; require review before archive, move, delete, or send.
3. Add a meeting workflow that uses consent-aware capture and generates searchable notes, decisions, and action items.
4. Add opt-in notification reminders for routines and wellbeing check-ins.
5. Add a YouTube planning workflow with original-content and child-safety checks; require approval before upload or publish.
6. Add portfolio import or manual entry and sourced price updates; keep all investment decisions and trades with the user.
7. Package and distribute a native Android app if Play Store delivery is preferred over PWA installation.
