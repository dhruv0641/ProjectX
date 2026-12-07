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

## Private Supabase setup

1. In Supabase Authentication → Providers, enable Google and add a Google OAuth client ID and secret. The OAuth redirect URI in Google Cloud must be `https://ilsnnaaggojurvgnxaec.supabase.co/auth/v1/callback`.
2. In Supabase Authentication → URL Configuration, add `https://projectx-gray-iota.vercel.app` as the Site URL and as an allowed redirect URL. Add `http://127.0.0.1:5173` for local development if needed.
3. Run [`supabase/setup.sql`](supabase/setup.sql) in the Supabase SQL Editor. It creates the private `user_workspaces` table with per-user row level security and revokes client access to the earlier name-based `workspaces` table.
4. Production Vercel environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. These are already configured for the Vercel project. For local development, copy `.env.example` to `.env.local` and supply the publishable key.
5. Deploy after the provider and SQL are ready. Existing local data is not migrated automatically. Export a JSON backup from the older version and restore it after signing in.

Workspace data is cached per authenticated user in browser storage and synced to Supabase. Google authentication is required to open the app. Edits made simultaneously on different devices may still overwrite each other; conflict resolution is not implemented yet.

## Vercel

The repository includes `vercel.json` for the Vite build. Connect the GitHub repository in Vercel for automatic deployments, or deploy manually with `vercel deploy --prod --yes`.
