# CyberOps Project Management Tool

Enterprise platform that replaces CNPL's spreadsheet-driven VAPT operations.
End-to-end lifecycle from lead → onboarding → assessment → Stage 2 revalidation → reporting → billing, with automatic CERT-In Audit Metadata Format export.

## Repo Layout (Turborepo + pnpm workspaces)

```
.
├── apps/
│   └── web/                # Next.js 15 (App Router) — primary frontend
├── packages/
│   ├── ui/                 # ShadCN-based component library
│   ├── types/              # Shared TypeScript domain types
│   ├── mock-data/          # Realistic seed data driving the demo UI
│   └── config/             # Shared tsconfig / eslint / tailwind preset
├── Audit_Metadata_Format.xlsx   # CERT-In template (reference, do not edit)
├── CNPL_Project_Management.xlsx # Current ops sheet (reference)
└── CyberOps_Spec.docx           # Source build spec
```

## Prerequisites

- Node.js >= 20 LTS — https://nodejs.org/en/download
- pnpm >= 9 — `npm i -g pnpm` (after installing Node)

## Quick start

```powershell
# from D:\VAPT Management Tool
pnpm install
pnpm dev
```

The web app starts at http://localhost:3000.

## Roles & demo login

Click the role switcher in the top-right of the dev login screen to demo any of:
Business Head · Account Manager · Technical Head · Technical Lead · L3 · L2 · L1 · Intern · Finance · QA · Client.

The sidebar and feature visibility change per role (RBAC).

## Status

Phase 1 — Frontend with all features, mock data, RBAC. Backend (FastAPI + PostgreSQL) follows.
