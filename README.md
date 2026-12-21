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

Enter a username to open a workspace. The original 111 replies remain intact and 81 additional shared replies cover FV installation, DSL, FTTH, billing, objections, holds, follow-up, and handover (192 shared replies across 15 categories). Shared replies are protected: users can favorite or pin them and save a personal version, but cannot delete or change the shared copy. Each username has its own custom replies, private categories, favorites, pins, recent-copy list, recoverable deleted replies, theme, handling preferences, service workflow, and personal versions of shared replies.

**Username-only is not authentication.** Workspace data is stored in this browser's `localStorage`, not on a server. Anyone using this browser can enter the same username and access that local workspace. The same username on another device starts a separate workspace; there is no cross-device sync or account recovery. Export a backup before clearing browser data. Do not save sensitive customer details.

Add personal replies with **Add my reply**. Create private categories from the sidebar. Search aliases/keywords can be Arabic and English. Use the pencil on a shared reply to customize it for the current username; the reset control restores the shared version in that workspace. Personal deletions go to **Recently deleted** and can be restored. Shared content is bundled in `src/data/replies.json` and `src/data/expandedReplies.ts`; personal edits never mutate it.

Use **Export my backup** to save personal replies, categories, favorites, pins, handling workflow, notes, and overrides as JSON. Import validates the file and replaces only that username's workspace data. Shared defaults cannot be replaced. Earlier workspace backups still load with defaults for new workflow fields. **Export TXT** downloads the full reply library as text.

## Personalization and handling

The **Customer details** section of the side panel accepts optional customer name, mobile, landline, ticket/reference, appointment, and confirmed estimate. Fields are plain text so leading zeroes remain intact. Customer details exist only in page memory for the current chat and are cleared with **Clear customer details** (or everything at once with **New chat**); they are not stored in localStorage or workspace backups. Shared and personal replies can use `{customer}`, `{phone}`, `{landline}`, `{number}`, `{ticket}`, `{reference}`, `{appointment}`, `{estimate}`, `{duration}`, and `{issue}`. Empty optional values are omitted and the preview updates as details change.

Add several replies to the composer (each becomes its own part that you can edit, reorder or remove; adding never overwrites existing text), step back with Undo, clear it, then copy. Copy does not send anything. The handling workspace tracks service, issue, stage, mood, service-specific checklist steps, session notes, adjustable hold/no-response reminders, and a copyable handover. Reminders only show an in-app alert; they never send a customer message.

## Features

- Search Arabic/English text, title, category, custom keywords, and slash shortcuts (`/fv01`). Every word must match, in any order; exact code and title matches rank first; common Arabic letter variants and diacritics are ignored. `/` or Ctrl/⌘+K focuses search, ↑/↓ choose a result, Enter copies it, Shift+Enter adds it to the composer, Esc clears.
- Per-username favorites, pinned replies, custom replies/categories, recent copies, theme, handling state, and recoverable trash.
- Personalize `{number}`, `{phone}`, `{landline}`, `{issue}`, `{customer}`, `{ticket}`, `{appointment}`, `{estimate}`, `{duration}`, and other variables in both shared and custom replies.
- Combined composer supports adding multiple replies, edit-before-copy, undo, clear, and copy.
- Service-aware checklists and suggestions for FV installation, DSL, FTTH, billing, and customer care; configurable hold and no-response reminders.
- Copy feedback only appears after clipboard writing succeeds; failures provide a manual-copy fallback.
- Desktop-first two-pane layout (library on the left; composer, customer details and handling workspace in a side panel that stays visible while you browse). Below ~1150px the panel becomes a slide-over opened from the **Composer** button.
- Responsive layout, Arabic RTL response text, keyboard shortcuts, reduced-motion support, and light/dark mode.
- User-provided illustrations optimized as WebP; one hero variant is selected per browser-tab session.
- Corrupted saved workspace data falls back safely. Existing QuickReply browser edits are migrated into the first username's private workspace.

## Architecture

`src/App.tsx` contains the UI and workspace interactions. `src/data/replies.json` preserves the initial 111 shared replies, and `src/data/expandedReplies.ts` adds the support journey library. `src/lib/storage.ts` validates/migrates workspace data and stores username-keyed profiles in localStorage. `src/lib/helpers.ts` resolves placeholders, downloads, and IDs. There is no backend or server-side identity service.

## Deployment

- Live site: [https://we-chat-lazy.vercel.app](https://we-chat-lazy.vercel.app)
- Project repository: [https://github.com/ahmdnasser/DigitalSupportWe](https://github.com/ahmdnasser/DigitalSupportWe)
- Vercel project and build settings: [docs/DEPLOYMENT.txt](docs/DEPLOYMENT.txt)

## Limitations

- Username-only profiles are local browser profiles, not private accounts; usernames are not verified.
- Workspaces do not synchronize across browsers or devices and cannot be recovered without a backup.
- There is no shared database or central admin editor. Updating the 192 shared templates requires a code change and deployment.
- Bundled replies are examples, not verified company policy. Confirm wording against authorized procedures.
