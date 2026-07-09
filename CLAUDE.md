# CLAUDE.md

Guidance for working in this repo. A **VAPT (Vulnerability Assessment & Penetration Testing) Management Tool** — a full‑stack app for the audit lifecycle (leads → assessment → Stage 2 → reporting → billing), with a Word (`.docx`) report generator as the centerpiece.

## Repo layout — two independent apps

```
client/   Next.js 15 + React 19 + Tailwind 3.4, Turborepo + pnpm workspaces
          apps/web            the app (App Router, all feature pages)
          packages/types      domain model + RBAC (single source of truth)
          packages/config     shared tsconfig / eslint / tailwind preset (design tokens)
          packages/mock-data   seed data for demo pages (being replaced by the real backend)

server/   Express 5 + Prisma 7 + TypeScript (ESM), tsx watch
          real backend: auth, projects, reports (+ report sections), assessment catalogs
```

`client/CLAUDE.md` is **stale** (mock-data era) — trust this file and the code.

## Commands

Run each app from its own directory.

```bash
# Frontend (Next.js — http://localhost:3000, falls back to :3001 if taken)
cd client && pnpm --filter @cyberops/web dev
pnpm --filter @cyberops/web type-check      # tsc --noEmit for the web app

# Backend (Express — http://localhost:4000)
cd server && npm run dev                     # tsx watch src/server.ts
cd server && npx tsc --noEmit                # type-check the server
cd server && npm run db:seed                 # seed login: admin@codecnetworks.com / Admin@1234
```

Both dev servers are long-running; launch detached when you need to probe them (see the PowerShell note below). Always run **both** type-checks after backend+frontend changes.

### Database & migrations (remote Supabase Postgres)

`server/.env` holds `DATABASE_URL` (pooler `:6543`) and `DIRECT_URL` (`:5432`, used for migrations). Confirm before running migrations — they hit the shared remote DB.

```bash
cd server
npx prisma migrate dev --name <change>   # additive changes apply cleanly
npx prisma generate                      # ALWAYS run after — client output is custom (src/generated/prisma)
```

- The Prisma client generates to **`server/src/generated/prisma`** (not `node_modules`). `migrate dev` usually regenerates, but if `tsc` reports a missing model/field, run `npx prisma generate` explicitly.
- Destructive / unique-constraint migrations fail in this non-interactive shell → hand-author the `migration.sql` and run `npx prisma migrate deploy`.

## Backend pattern — vertical slice

Each feature is one slice, wired in `src/routes/index.ts`:

```
validations/<f>.validation.ts   Zod schema (+ inferred Input type)
services/<f>.service.ts         Prisma calls (pure data layer)
controllers/<f>.controller.ts   thin: read params, call service, res.json
routes/<f>.routes.ts            requireAuth + validateBody(schema) + asyncHandler
```

Validation errors surface the offending field (see `middleware/errorHandler.ts`). Mirror an existing slice (e.g. `report-type`, `team-member`) when adding one.

## Reports — the core feature

**Editor:** `client/apps/web/app/(app)/reports/[projectId]/stage1/page.tsx` + `components/report/cover-document-control.tsx`.

**Section-per-table:** the report root lives in `reports`; each section is its own table with an FK to the report (`report_methodology`, `report_engagement_scope`, `report_team`, `report_tools`, `report_scanning_phases`, `report_findings`). Sections load together via `withSections` in `report.service.ts` and save through per-section `PUT /api/reports/:id/<section>` endpoints. To add a section: new table + validation + service (bulk-replace in a `$transaction`) + controller + route + client API + a mapper in the persistence hook + hydrate in the cover component.

**Client persistence:** `client/apps/web/lib/reports/use-report-persistence.ts` owns one report id shared across sections and exposes per-section saves + `saveAll`. The editor has a global **Save document** button plus a **Save** button per section.

**`.docx` generation:** `server/src/services/report-docx.service.ts` fills `server/template/stage1-template.docx` via **docxtemplater** (no Python). The template is modified in place by **idempotent, versioned `template/prep-*.mjs` scripts** (PizZip) that inject tags:
- `{tag}` — value substitution
- `{#loop}…{/loop}` — repeat a table **row** (tools/team/exec-summary) or, in its own paragraphs, repeat **paragraphs** (scanning phases, actionable recommendations)
- `{@rawXml}` — inject server-built OOXML (Detailed Observations block, scanning-methodology rich text). Evidence images embed via `report-html.service.ts` (`htmlToBodyXml`) into `word/media` + rels.

Findings render into: **Executive Summary** table (row loop), **Actionable Recommendations** page-14 list (`{title} – {recommendation}`), and **Detailed Observations** (raw OOXML tables + PoC images). Verify template edits by rendering a sample report and grepping `word/document.xml` for the values and for leftover `{…}` tags.

## Frontend conventions

- Signed-in pages live under `app/(app)/`; the group layout enforces the session and renders `AppShell`. Use `useCurrentSession()` inside; pages start with `if (!hasCapability(role, '<cap>')) return <Forbidden />`.
- **RBAC:** gate UI via `hasCapability(role, cap)` from `@cyberops/types` — never inline role checks.
- **Real vs mock data:** demo pages read `@cyberops/mock-data`; real records come from the backend (`lib/api/*`). Pages that must show real (backend) records fetch from the API and fall back / branch when an id isn't in mock-data (see the projects detail page).
- **Theme:** light/dark via CSS variables in `app/globals.css` + `lib/theme.ts` (`useTheme`), toggled in `app-shell.tsx`. Design tokens live in `packages/config/tailwind.preset.ts` — extend, don't hardcode colors. Accent is a single professional blue; status colors (green/amber/red) are semantic.
- **Auth is demo-mode** (localStorage session); a real backend auth swap comes later.

## Environment gotchas (Windows dev box)

- **PowerShell tool calls** need PATH rehydrated first: `$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")`. Launch dev servers detached via `Start-Process cmd.exe /c "... > .dev-server.log 2>&1"`.
- **Word locks the template** (`~$…docx`): before running a `prep-*.mjs`, `Stop-Process -Name WINWORD -Force` and remove the `~$` lock file.
- CORS in dev allows any localhost port; server accepts `express.json({ limit: '25mb' })` (base64 evidence images).

## Not built yet / notes

- No test runner is wired (`server` test script is a stub; adding one means updating `turbo.json` too).
- Backend projects don't yet carry the rich mock fields (client, team, assessments); the real project detail page shows stored fields + a report link only.
- Root reference files must not be edited: `CyberOps_Spec.docx`, `Audit_Metadata_Format.xlsx`, `CNPL_Project_Management.xlsx`.
