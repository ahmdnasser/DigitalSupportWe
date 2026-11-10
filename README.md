# We Digital Support

An independent support-reply dashboard with shared, protected Arabic templates and personal browser workspaces. The purple interface is an inspiration only; this tool is not affiliated with or endorsed by WE.

## Install and run

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

Vite prints the local URL. Production output is written to `dist/`.

## Workspaces and replies

Enter a username to open a workspace. The bundled 111 replies in 10 categories are shared and protected: users can favorite them or save a personal version, but cannot delete or change the shared copy. Each username has its own custom replies, private categories, favorites, recent-copy list, theme, handling preferences, and personal versions of shared replies.

**Username-only is not authentication.** Workspace data is stored in this browser's `localStorage`, not on a server. Anyone using this browser can enter the same username and access that local workspace. The same username on another device starts a separate workspace; there is no cross-device sync or account recovery. Export a backup before clearing browser data. Do not save sensitive customer details.

Add personal replies with **Add my reply**. Create private categories from the sidebar. Use the pencil on a shared reply to customize it for the current username; the reset control restores the shared version in that workspace. Shared reply data is bundled in `src/data/replies.json` and never written by workspace edits.

Use **Export my backup** to save personal replies, categories, favorites, preferences, and overrides as JSON. Import validates the file and replaces only that username's workspace data. Shared defaults cannot be replaced. **Export TXT** downloads the visible reply library as text.

## Features

- Search Arabic and English reply text, titles, categories, and shortcut codes.
- Per-username favorites, custom replies/categories, recent copies, theme, and handling notes.
- Personalize `{number}`, `{issue}`, `{customer}`, `{ticket}`, `{duration}`, and other variables before copying.
- Copy feedback only appears after clipboard writing succeeds; failures provide a manual-copy fallback.
- Responsive layout, Arabic RTL response text, keyboard shortcuts, reduced-motion support, and light/dark mode.
- User-provided illustrations optimized as WebP; one hero variant is selected per browser-tab session.
- Corrupted saved workspace data falls back safely. Existing QuickReply browser edits are migrated into the first username's private workspace.

## Architecture

`src/App.tsx` contains the UI and workspace interactions. `src/data/replies.json` is the immutable shared library. `src/lib/storage.ts` validates workspace data and stores username-keyed profiles in localStorage. `src/lib/helpers.ts` handles variables, downloads, and IDs. There is no backend or server-side identity service.

## Deployment

- Live site: [https://we-chat-lazy.vercel.app](https://we-chat-lazy.vercel.app)
- Project repository: [https://github.com/ahmdnasser/DigitalSupportWe](https://github.com/ahmdnasser/DigitalSupportWe)
- Vercel project and build settings: [docs/DEPLOYMENT.txt](docs/DEPLOYMENT.txt)

## Limitations

- Username-only profiles are local browser profiles, not private accounts; usernames are not verified.
- Workspaces do not synchronize across browsers or devices and cannot be recovered without a backup.
- There is no shared database or central admin editor. Updating the 111 shared templates requires a code change and deployment.
- Bundled replies are examples, not verified company policy. Confirm wording against authorized procedures.
