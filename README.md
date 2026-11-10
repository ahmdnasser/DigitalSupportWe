# QuickReply Support Toolkit

A personal, unofficial Arabic canned response dashboard built with React, TypeScript, and Vite. It uses a purple-inspired visual palette and is not affiliated with, endorsed by, or operated by WE. No official logo or company policy claims are included.

## Install and run

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
npm run build
npm run preview
```

Vite prints the local development or preview URL. Production output is written to `dist/`.

## Features

- 111 original Arabic replies across 10 default support categories. Their codes, text, categories, and IDs are retained.
- Search by Arabic or English text, shortcut, title, and category; category filtering and favorites.
- Copy with confirmation, recently copied shortcuts, and variable prompts for `{number}`, `{issue}`, `{customer}`, `{ticket}`, `{duration}`, and other `{variable}` names.
- Add, edit, and confirm deletion of replies. Create custom categories.
- Local browser persistence for replies, categories, theme, and recent items. Import validated JSON, export JSON/TXT, and restore defaults with confirmation.
- Responsive layout, Arabic RTL response content, light and dark themes, and keyboard shortcuts: Ctrl/⌘+K search, Ctrl/⌘+N add, Esc close.

## Architecture

`src/App.tsx` contains the dashboard and interaction flows. `src/data/replies.json` is the default response library. `src/lib/storage.ts` handles local persistence and import validation. `src/lib/helpers.ts` handles variable substitution, downloads, and IDs. `src/styles.css` contains responsive styles and both themes. There is no backend or synchronization service.

## Manage replies and data

Use **Add Response** to create a reply, choose a category, and include variables in braces. Add custom categories from the sidebar. Edit or remove cards using their controls. Star a reply to favorite it.

Use **Export JSON** for a restorable backup and **Import JSON** to replace the current library after validating the file and confirming the replacement. **Export TXT** downloads a readable text copy. The reset action restores the original bundled replies and clears custom categories and recent-copy history. Export a backup before replacing or resetting data.

Local data is specific to the browser and device; it is not encrypted or synchronized. The app does not upload responses. Do not store real customer information, credentials, one-time codes, or sensitive operational details in saved templates. Verify reply wording against your authorized procedures before use.

## Deploy

Live production site: [https://we-chat-lazy.vercel.app](https://we-chat-lazy.vercel.app). Source: [GitHub](https://github.com/ahmdnasser/DigitalSupportWe).

Deployment settings and verification are in [docs/DEPLOYMENT.txt](docs/DEPLOYMENT.txt). Vercel uses the Vite preset, `npm install`, `npm run build`, and `dist`.

## Limitations

- There is no account system, team sharing, central database, or cross-device sync.
- Browser clipboard permissions and localStorage availability depend on the browser and deployment context.
- The bundled responses are example templates, not verified company policy.
- Focused automated unit tests cover variable substitution, localStorage persistence, corrupted data fallback, and JSON import validation. Search, themes, and variable copy were also exercised in the production preview.
