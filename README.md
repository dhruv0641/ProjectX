# ProjectX

A personal, responsive project workspace built with React, TypeScript, and Vite. Designed for one person, with a simple project/task model that can be extended with a shared backend later.

## Run locally

Requires Node.js 22.12+ (Node 24 recommended).

```sh
npm install
npm run dev
```

Open the Local URL printed by Vite. Keep using the same hostname and port: browser storage is scoped to that origin.

```sh
npm run build
npm test
npm run preview
```

## Included

- Overview with project counts, active work, today's deadlines, and completion progress.
- Projects with colors, descriptions, and notes; create, edit, and delete empty projects.
- Board and list views; drag tasks between columns on desktop or change status using the select control on any device.
- Tasks with priorities, due dates, descriptions, and checkable subtasks.
- Today includes unfinished due and overdue tasks. Search, priority filters, and sorting work within the current view.
- Task deletion with undo, browser persistence, validated JSON backup/restore, and cross-tab updates.
- Mobile navigation, stacked mobile boards, keyboard-accessible dialogs, and reduced-motion support.
- Recovery mode prevents automatically overwriting unreadable saved data.

## Data and current scope

Data is saved to localStorage under `projectx.workspace.v1`. The entry screen is a local profile prompt, not authentication. It does not verify a Google account or restrict access on a shared device. There is no backend, cross-device sync, or shared-user access. Clearing browser data removes the workspace; export backups from **Settings & backups** regularly. Import replaces the workspace after confirmation. The app starts empty with a Personal project.

Browser storage updates are synchronous; opening multiple editors in separate tabs can still overwrite changes to the same task. Avoid simultaneous editing until server-side concurrency is added. Notes save when the editor loses focus; a Save notes button is also available.

Google Fonts is the only external asset request; local sans-serif fallbacks are used when unavailable. No task data is sent to a server.

## Next phase

For the original 3–5-person option: add authentication, a database, project memberships, assignees, comments, and conflict handling before enabling shared work. The current personal version deliberately has no placeholder team or authentication controls.

## Vercel

Import `https://github.com/dhruv0641/ProjectX` in Vercel. The included `vercel.json` selects Vite, runs `npm run build`, and serves `dist`. No environment variables are needed for the local entry flow. Vercel hosting does not sync browser data across devices.
