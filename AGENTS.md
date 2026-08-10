# BiblioBingo — Agent Instructions

> **Expo has changed.** Always read the [exact versioned docs (v56)](https://docs.expo.dev/versions/v56.0.0/) before writing any Expo-related code.

## Project Overview

BiblioBingo is a React Native / Expo app for tracking reading challenges via bingo grids. Users add bingo grid to their profile and mark cells when they finish a book.

**Stack:** Expo ~54 · expo-router ~6 · React Native 0.81 · TypeScript · Supabase (auth + DB) · TanStack Query v5

## Setup

1. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` with the **dev** project's values (see Environments below).
2. `npm install`
3. `npx supabase login`.
4. Database: `npx supabase db push --db-url <dev-db-url>` to apply `supabase/migrations/` (schema changes are migration files from here on, not a hand-pasted schema dump — see Database Migrations below). `db push` has no `--project-ref` flag (unlike `functions deploy`/`secrets set`) — `<dev-db-url>` is the dev project's connection string from Project Settings → Database → Connection string (URI tab), with the DB password filled in and percent-encoded if it has special characters.
5. Edge Functions (`supabase/functions/`): `npx supabase functions deploy <name> --project-ref <dev-ref>` per function (run `npm run test:functions` first — see Dev Commands).

## Environments

Two separate Supabase projects exist — there is no paid branching, so this is the dev/prod split:

- **Prod** — the project referenced by `supabase/config.toml`'s `project_id`. This is the CLI's default link; never `supabase link` over it.
- **Dev** — a second, independent Supabase project (own database, own auth users, own storage, own Edge Function secrets). Nothing about it lives in `config.toml`.

To target dev with most CLI commands, pass `--project-ref <dev-ref>` explicitly (`functions deploy`, `secrets set`, …) instead of re-linking — re-linking would rewrite the committed `project_id` and risk an accidental push to prod later. `db push` is the exception: it has no `--project-ref` flag, so target dev with `--db-url <dev-db-url>` instead (see Setup above) — still without touching the linked project. `.env` holds the dev project's `EXPO_PUBLIC_SUPABASE_URL`/`KEY` for day-to-day work; `.env.production` (gitignored) holds prod's, used only for release builds.

Both projects need migrations and Edge Functions deployed to them independently — deploying to one does not affect the other. Edge Function secrets are per-project too: `SUPABASE_URL`/`SUPABASE_ANON_KEY`/`SUPABASE_SECRET_KEYS` are auto-injected by Supabase on both (the `SUPABASE_` prefix is reserved — `supabase secrets set` will refuse to set it manually), but custom secrets (e.g. `SENTRY_DSN`) must be set on each project separately via `supabase secrets set <NAME>=<value> --project-ref <ref>`.

## Dev Commands

| Command                   | Purpose                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------- |
| `npm start`               | Start Expo dev server                                                                 |
| `npm run android`         | Open on Android                                                                       |
| `npm run ios`             | Open on iOS                                                                           |
| `npm run web`             | Open in browser                                                                       |
| `npx expo start --tunnel` | Use when on a restrictive network (ngrok tunnel)                                      |
| `npm run test:functions`  | Run `supabase/functions/` tests (needs `npx supabase start` — Docker — running first) |

## Architecture

```
app/               # expo-router file-based routes
  _layout.tsx      # Root layout: QueryClientProvider + AuthGuard (redirects unauthenticated users)
  (auth)/          # login, register screens
  (tabs)/          # Main tab navigator (index, books, profile)
  bingo/[id].tsx   # Individual bingo grid detail page
components/
  bingo/           # BingoGrid, BingoCard, BingoCell, etc.
  books/           # BookCard, BookDetailModal
  ui/              # Shared UI primitives (AuthScreen, ModalSheet, PageHero, …)
constants/theme.ts # Single source of truth for Colors, FontSize, FontWeight, Spacing, BorderRadius
hooks/             # Data hooks: useAuth, useBingos, useBooks, useProfile, useThemes
lib/               # supabase.ts (client), auth.ts (sign-in/out helpers)
query/             # TanStack Query client config
types/index.ts     # All shared TypeScript types
supabase/migrations/      # DB schema as sequential migration files (tables, RLS, grants, triggers) — source of truth, applied via `supabase db push`
supabase/functions/       # Edge Functions (Deno/TypeScript) — badge awarding, inactivity reminders
  _shared/                # Business logic + testSupport.ts fixtures; *.test.ts run via `npm run test:functions`
  <function-name>/index.ts# Thin HTTP handler per function (auth + wiring only, not unit-tested)
```

## Key Conventions

- **Theme tokens only** — never hardcode colors, font sizes or spacing; always import from `constants/theme.ts`.
- **No style duplication** — extract repeated `StyleSheet` declarations into shared style objects or into `components/ui/` primitives. Never copy-paste style blocks between components.
- **No code duplication** — extract any logic or JSX repeated across two or more files into a shared hook (`hooks/`) or component (`components/ui/`). Prefer composition over copy-paste.
- **Small focused components** — split large components into smaller single-responsibility pieces. If a component has more than one clear visual section or more than ~100 lines of JSX, extract sub-components.
- **Data fetching via hooks** — all Supabase queries live in `hooks/use*.ts` files using TanStack Query. Do not call `supabase` directly inside components.
- **File-based routing** — route files follow expo-router conventions; group folders `(auth)`, `(tabs)` are layout groups not URL segments.
- **Grid sizes** — only `3 | 6 | 9 | 12 | 24 | 36 | 48 | 60` cells are valid (`GridSize` type). A 4×3, 8×3, or 12×3 layout corresponds to these values.
- **RLS enforced** — Supabase Row Level Security is enabled on all tables. Every query is scoped to the authenticated user. Admins use the `is_admin()` SQL function.
- **No business logic in SQL migrations** — `supabase/migrations/` is schema, RLS, and trivial mechanical triggers only (`updated_at` stamping, `handle_new_user`'s row creation on signup). Any rule with branching, multi-step orchestration, or side effects (grants, tier rewards, dedup guards, atomic consumption of a resource) belongs in a Supabase Edge Function — a thin `supabase/functions/<name>/index.ts` calling a tested `_shared/<name>.ts`, same pattern as `evaluate-cell-badges` — never in a `plpgsql` function defined in a migration. This is a deliberate, permanent rule, not a one-off cleanup: it exists so business logic stays readable in TypeScript and testable via `deno test`, instead of accumulating as opaque SQL only a `db push` away from production.
- **No test framework** — for the app itself (everything outside `supabase/functions/`); do not generate test files for it unless explicitly asked. `supabase/functions/_shared/` is the exception: business logic there takes a real `SupabaseClient` and is tested with `deno test` (via `npm run test:functions`) against a real local Postgres started by `supabase start` — not mocks, and not the app's convention. Each function's `index.ts` (HTTP handler/auth wiring) is thin and deliberately left untested; verify it manually in the app after `supabase functions deploy`.
- **Accessibility always** — every interactive element must have `accessibilityRole` and `accessibilityLabel`. Images must be either labeled or marked `accessible={false}` if decorative. Modals must have `accessibilityViewIsModal={true}`. Never convey state (completion, selection, error) through color alone — always pair color with text or `accessibilityState`.

## Data Model (key types)

See [types/index.ts](types/index.ts) and [supabase/migrations/](supabase/migrations/) for the full schema.

| Type        | Notes                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------ |
| `Bingo`     | Has `cells: BingoCell[]`; `grid_size: GridSize`; optional `is_global`, `is_thematic` flags |
| `BingoCell` | `position` (0-indexed), optional `theme_id` linking to a `Theme`                           |
| `Theme`     | Admin-managed reading prompts; `category: ThemeCategory` maps to a pastel block color      |
| `Profile`   | One per user; `is_admin` gates admin features; `main_grid_size` is user preference         |

## Design System

See [DESIGN.md](DESIGN.md) for the full token specification.

- **Palette:** monochrome base (black/white) + pastel block colors (green, orange, cream, mauve, blue, yellow, navy).
- `pickBlockColor(id)` in `constants/theme.ts` deterministically picks a block color from a string id.
- `CategoryBlock` maps theme categories to their canonical pastel color.
- Typography uses `figmaSans` variable font weight (approximated with system font in RN).
- Border radius uses pill shapes (`BorderRadius.pill = 50`) for CTAs.
