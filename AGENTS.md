# BiblioBingo — Agent Instructions

> **Expo has changed.** Always read the [exact versioned docs (v56)](https://docs.expo.dev/versions/v56.0.0/) before writing any Expo-related code.

## Project Overview

BiblioBingo is a React Native / Expo app for tracking reading challenges via bingo grids. Users add bingo grid to their profile and mark cells when they finish a book.

**App:** Expo ~54 · expo-router ~6 · React Native 0.81 · TypeScript · TanStack Query v5 · Better Auth client (session in SecureStore)
**API (`api/`):** Express 5 · TypeScript strict · Prisma 7 on Neon Postgres · Better Auth · zod · Sentry · deployed on Vercel

## Setup

1. App: copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` (see Environments below), then `npm install`.
2. API: `cd api`, copy `api/.env.example` to `api/.env` and fill it with the **dev** branch values, then `npm install` (the API has its own `package.json` and `node_modules`).
3. Database: `cd api && npm run prisma:deploy` applies `api/prisma/migrations/` to the branch in `DIRECT_URL`.
4. Local API: `cd api && npm run dev` (port 3000). From a phone, use the computer's LAN IP in `EXPO_PUBLIC_API_URL`.

## Environments

One Neon project, one branch per environment — never point a command at the wrong one:

- **`main`** — prod. Served by the Vercel **Production** environment of the API project (`https://api.bibliobingo.fr`).
- **`dev`** — day-to-day work: `api/.env` and the Vercel **Preview** environment.
- **`test`** — `npm test` only (`TEST_DATABASE_URL` / `TEST_DIRECT_URL`); the test setup refuses to run if it equals `DATABASE_URL` / `DIRECT_URL`.

`DATABASE_URL` is the pooled URL (runtime), `DIRECT_URL` the direct one (`prisma migrate`, scripts). Secrets live only in `api/.env` (gitignored) and in the Vercel environment variables, never in git. The backoffice is a separate repository (`BiblioBingo/BO`) calling the `/admin/*` routes with an admin session.

## Dev Commands

| Command                                | Purpose                                                              |
| -------------------------------------- | -------------------------------------------------------------------- |
| `npm start`                            | Start Expo dev server                                                |
| `npm run android` / `npm run ios`      | Open on Android / iOS                                                |
| `npx expo start --tunnel`              | Use when on a restrictive network (ngrok tunnel)                     |
| `cd api && npm run dev`                | Local API (watch mode)                                               |
| `cd api && npm test`                   | API tests (vitest + supertest) against the Neon `test` branch        |
| `cd api && npm run typecheck`          | API type check                                                       |
| `cd api && npm run prisma:deploy`      | Apply the migrations to the branch in `DIRECT_URL`                   |
| `cd api && npm run seed -- --confirm-host=<host>` | Fictional catalogue for an empty dev branch (never prod)  |

## Architecture

```
app/               # expo-router file-based routes
  _layout.tsx      # Root layout: QueryClientProvider + AuthGuard (redirects unauthenticated users)
  (auth)/          # login, register, forgot/reset password screens
  (tabs)/          # Main tab navigator
  bingo/[id].tsx   # Individual bingo grid detail page
components/        # UI grouped by domain (bingo, books, friends, profile, ui)
constants/theme.ts # Single source of truth for Colors, FontSize, FontWeight, Spacing, BorderRadius
hooks/             # Data hooks (TanStack Query → lib/api.ts) and useAuth
lib/api.ts         # Typed fetch to the API: session cookie, ApiError(status), 401 → local sign-out
lib/authClient.ts  # Better Auth client (expo plugin, SecureStore)
lib/auth.ts        # Sign-in/up, password reset, auth error messages
query/             # TanStack Query client config
types/index.ts     # All shared app types
api/
  prisma/schema.prisma   # Database schema (public file: no real data, secrets or e-mails)
  prisma/migrations/     # Migration history (+ raw SQL for CHECKs, partial indexes, updated_at triggers)
  src/app.ts             # Express app (Vercel serves its default export); src/dev.ts runs it locally
  src/auth.ts            # Better Auth config (bcrypt hashes migrated from Supabase still verify)
  src/routes/            # Thin route handlers: auth middleware + zod parsing + one service call
  src/services/          # Business logic, Prisma, tested
  src/middleware/        # requireAuth, requireAdmin, requireCron, rateLimit (in database), errors, cache
  src/lib/               # e-mail (Resend), Expo push, JSON serialisation, HttpError
  test/                  # vitest + supertest, real Postgres, fixtures cleaned after each test
  vercel.json            # Region and the two Vercel Schedules (cron routes, CRON_SECRET)
```

## Key Conventions

- **Shared text** — use `Text` / `TextInput` from `components/ui/`, never from `react-native`: they pick the font file matching `fontWeight`. Titles set `fontFamily: FontFamily.heading` and no `fontWeight`. Screens use `Screen` (paper background) as their root.
- **Theme tokens only** — never hardcode colors, font sizes or spacing; always import from `constants/theme.ts`.
- **No style duplication** — extract repeated `StyleSheet` declarations into shared style objects or into `components/ui/` primitives. Never copy-paste style blocks between components.
- **No code duplication** — extract any logic or JSX repeated across two or more files into a shared hook (`hooks/`) or component (`components/ui/`). Prefer composition over copy-paste.
- **Small focused components** — split large components into smaller single-responsibility pieces. If a component has more than one clear visual section or more than ~100 lines of JSX, extract sub-components.
- **Data fetching via hooks** — every API call lives in a `hooks/use*.ts` file using TanStack Query and `api()` from `lib/api.ts`. Components never call `fetch` or `api()` directly. Branch on `ApiError.status` (404, 409…), never on message text.
- **File-based routing** — route files follow expo-router conventions; group folders `(auth)`, `(tabs)` are layout groups not URL segments.
- **Grid sizes** — only `3 | 6 | 9 | 12 | 24 | 26 | 36 | 48 | 60` cells are valid (`GridSize` type, `GRID_SIZES` in `api/src/routes/schemas.ts`). `26` is reserved for the alphabet grid: the app draws each cell's letter from its position, so its themes must stay in A–Z order.
- **Authorization in the API** — the database has no RLS: every route scopes its queries to `currentUser(req)` explicitly, admin routes sit behind `requireAdmin`, cron routes behind `requireCron`. Every authorization rule has an "allowed" and a "refused" test. Request bodies are parsed with zod `.strict()` whitelists.
- **No business logic in SQL** — migrations are schema, constraints and mechanical triggers only (`updated_at`). Any rule with branching, multi-step orchestration or side effects (grants, tier rewards, dedup guards, atomic consumption of a card) lives in `api/src/services/`, in a `prisma.$transaction` when atomicity matters. Raw SQL is limited to locks, single-query aggregates and what Prisma can't express, always parameterised (`$queryRaw`).
- **Tests** — the API is tested with vitest + supertest against a real Postgres (the Neon `test` branch), never mocks. The app itself has no test framework: do not generate test files for it unless explicitly asked; verify it with `npx tsc --noEmit` and in the app.
- **Accessibility always** — every interactive element must have `accessibilityRole` and `accessibilityLabel`. Images must be either labeled or marked `accessible={false}` if decorative. Modals must have `accessibilityViewIsModal={true}`. Never convey state (completion, selection, error) through color alone — always pair color with text or `accessibilityState`.
- **Visible text** — French, inclusive (point médian or neutral wording), always `tu`, warm and never pushy — in the app, in API e-mails and in error messages.

## Data Model (key types)

See [types/index.ts](types/index.ts) (app) and [api/prisma/schema.prisma](api/prisma/schema.prisma) (database).

| Type        | Notes                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `Bingo`     | A user's grid: `cells: BingoCell[]` (one per template position), `grid_size: GridSize`, `kind` (`custom` = made by its owner on a private template, deleted with it) |
| `BingoCell` | `position` (0-indexed), `theme` from the template; `id` is `null` until the cell gets a row             |
| `Theme`     | Admin-managed reading prompts; `category: ThemeCategory` maps to a block color; `periods` in English |
| `Profile`   | One per user; `is_admin` gates admin routes; `main_user_bingo_id` is the main grid                      |

## Design System

See [DESIGN.md](DESIGN.md) for the full token specification.

- **Palette:** navy ink on white, plus blocks in tints of the ink and of a coral accent (`Colors.block*`).
- `pickBlockColor(id)` in `constants/theme.ts` deterministically picks a block color from a string id.
- `CategoryBlock` maps theme categories to their canonical block color.
- Typography: DM Mono for titles, Nunito for the rest (static files in `assets/fonts/`, OFL). `DESIGN.md` still describes the previous monochrome / `figmaSans` look.
- Border radius uses pill shapes (`BorderRadius.pill = 50`) for CTAs.
