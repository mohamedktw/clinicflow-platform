# ClinicFlow — Appointment Management Platform

ClinicFlow is a full-stack appointment scheduling platform designed around realistic operational rules: provider availability, time zones, booking conflicts, idempotent requests, cancellations, role-based access, and audit history.

> **Repository status:** newly created starter codebase. It is intentionally documented as a new project; it does not claim a long development history or production usage.

## Stack

- **Web:** Angular 21, TypeScript, Signals, RxJS, standalone components
- **API:** Node.js 22+, Express 5, TypeScript, Zod
- **Data:** PostgreSQL, Prisma ORM
- **Quality:** Vitest, Angular component tests, ESLint, GitHub Actions
- **Local services:** Docker Compose

## Main workflows

1. A customer signs in and browses providers and services.
2. The customer checks provider availability in a selected time zone.
3. The customer books a slot. The API validates the request, checks for conflicts, and records an audit event.
4. A customer or staff member can cancel an appointment according to the cancellation policy.
5. Staff can search and paginate appointments by provider, status, and date range.

## Engineering concerns represented in the codebase

- Preventing overlapping bookings under concurrent requests (including a PostgreSQL exclusion constraint in the migration).
- Idempotency for retry-safe booking requests.
- Time-zone-aware availability and daylight-saving transitions.
- Optimistic concurrency when changing appointment status.
- Role-based API access and centralized validation/error handling.
- Server-side pagination and filtering.
- Audit history for important state changes.
- Frontend request cancellation and stale-response protection.

## Quick start

Requirements: Node.js 22+, npm 10+, Docker.

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev:api
```

In another terminal:

```bash
npm run dev:web
```

The API runs at `http://localhost:4000`; the Angular app runs at `http://localhost:4200`.

After signing in, use **New appointment** to choose a provider, service, date, and available time. Bookings are created for the signed-in account. The appointment list supports status filtering, refresh, pagination, and cancellation with a reason (at least 24 hours before the appointment).

The local seed also creates three sample appointments for Alex Taylor (demo), starting two days ahead on weekdays. Re-running the seed preserves existing sample appointments, including cancellations.

## Publish to a private GitHub repository

Create an empty private repository named `clinicflow-platform` on GitHub (do not initialize it with a README, license, or `.gitignore`), then run from this folder:

```bash
./scripts/push-to-github.sh https://github.com/YOUR_USERNAME/clinicflow-platform.git
```

The script initializes Git, commits the project, adds the remote, and pushes the `main` branch.

## Useful commands

```bash
npm run build:api
npm run build:web
npm run test:api
npm run lint
```

## Demo account

The seed script creates a staff account for local development. Set `SEED_STAFF_EMAIL` and `SEED_STAFF_PASSWORD` in `.env` before running the seed. Do not use the demo credentials in a deployed environment.

## Project map

```text
apps/
  api/                 Express API, domain services, Prisma schema and tests
  web/                 Angular application
 docs/                 Architecture, domain rules, and operational notes
 .github/workflows/    CI pipeline
```

## Scope and limitations

This repository is a realistic engineering starter, not a claim of a fully deployed commercial product. Before production use, add a production identity provider, secrets management, observability export, data-retention rules, accessibility review, and load/security testing. See `docs/architecture.md` and `docs/domain-rules.md`.
