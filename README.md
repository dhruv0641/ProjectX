# ProjectX

A personal, responsive project workspace built with React, TypeScript, Vite, and Supabase.

## Install from a browser

Open `https://projectx-gray-iota.vercel.app/` and choose **Install app**. On Chrome or Edge, accept the browser's install prompt. On iPhone, use the browser's **Share → Add to Home Screen** option. The installed app opens in its own window with a ProjectX icon. Use the same account as the website; installing does not create a second workspace. The app shell can reopen offline after its first online visit, and browser-saved changes retry cloud sync when a connection returns. A first-time sign-in still needs internet.

## Run locally

Requires Node.js 22.12+ (Node 24 recommended).

```sh
npm install
npm run dev
```

Create a `.env.local` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_ACCOUNT_EMAIL`, then open the Local URL printed by Vite.

```sh
npm run build
npm test
npm run test:ui
npm run preview
```

The browser tests use a local QA page and an installed Chrome browser. They cover workspace controls without using a production account. Supabase authorization and cross-device delivery still require a signed-in live check.

## Included

- Overview with project counts, active work, today's deadlines, and completion progress.
- Projects with colors, descriptions, and notes; create, edit, and delete empty projects.
- Board and list views; drag tasks between columns on desktop or change status using the select control on any device.
- Tasks with priorities, due dates, descriptions, and checkable subtasks.
- Task timer starts when a new task is created, unless you turn it off. Starting another task stops the previous timer. Pause or resume from the task card or task details; the overview shows today's time, total time, and time by project.
- Today includes unfinished due and overdue tasks. Search, priority filters, and sorting work within the current view.
- Task deletion with undo, browser persistence, validated JSON backup/restore, and cross-tab updates.
- Mobile navigation, stacked mobile boards, keyboard-accessible dialogs, and reduced-motion support.
- Recovery mode prevents automatically overwriting unreadable saved data.

## Data and account

Sign in with username `Dhruv0641` and the password for the Supabase account configured by `VITE_ACCOUNT_EMAIL`. The password is never stored in the repository. Supabase stores the account and workspace; the browser also keeps a local copy under `projectx.workspace.v1`. Changes sync across signed-in devices, with polling as a fallback when realtime is unavailable. If both devices edit the same workspace at once, the most recent whole-workspace save wins. Export backups from **Settings & backups** regularly.

The account uses the existing Supabase Auth user `dobariyadhurvvipulbhai@gmail.com`. The username shown in the app is `Dhruv0641`. A password reset link returns to this app so the owner can set a new password. Configure the production URL as an allowed redirect in Supabase Authentication > URL Configuration. Notes save when the editor loses focus; a Save notes button is also available.

To initialize cloud storage, run `supabase/user_workspaces.sql` in the Supabase SQL Editor. It creates the account-keyed table and adds owner-only row level security policies. Review any other policies already on this table. The app shows the exact cloud error if synchronization fails.

Time tracking uses `supabase/time_entries.sql` (already applied to the connected ProjectX Supabase project). It creates private time sessions and server-side start/stop functions. A unique partial index and per-account transaction lock ensure only one timer runs at a time, even when two devices act together. The app refreshes timer data across devices every three seconds and uses live seconds locally without writing every second. Time entries remain in Supabase after a task is deleted, preserving historical totals.

## Vercel

Import `https://github.com/dhruv0641/ProjectX` in Vercel. The included `vercel.json` selects Vite, runs `npm run build`, and serves `dist`. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_ACCOUNT_EMAIL` to the Vercel project before deployment.
