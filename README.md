# SENTINEL SOC — AI-Powered Security Operations Center

Production-oriented SOC platform: SIEM, IDS/IPS ingestion, incident response,
MITRE ATT&CK mapping, IOC management, risk scoring, real-time threat map, and
an AI security analyst grounded in real application data.

## Status: Phase 1 — Foundation (in progress)

This repo is being built **progressively**, module by module, not all at once.
Current state:

- [x] Project scaffold (Next.js 14 + TypeScript + Tailwind)
- [x] Prisma schema — full relational model (Users, Roles, Sessions, SecurityEvents,
      Incidents, IOCs, ThreatActors, Campaigns, Malware, MitreTechniques, Assets,
      AuditLogs, Notifications, DetectionRules)
- [x] Auth core: bcrypt hashing, JWT sessions, server-side RBAC (`lib/auth.ts`)
- [x] RBAC middleware skeleton (`middleware.ts`)
- [x] Risk scoring engine — deterministic weighted algorithm (`lib/risk-engine.ts`)
- [x] SIEM event ingestion + normalization (Suricata EVE JSON) (`lib/ingestion.ts`)
- [x] API routes: `GET/POST /api/events`, `GET/DELETE /api/events/:id`,
      `POST /api/ingestion/events`
- [x] Dev seed script (clearly separated from production, refuses to run in prod)
- [x] IOC CRUD + relationship graph (`/api/iocs`, `/api/iocs/:id`) — type
      detection/validation for IPv4/IPv6/domain/URL/email/hashes, upsert by
      (value, type), tag filtering, campaign/malware/threat-actor linkage
- [x] MITRE ATT&CK browser (`/api/mitre` grouped by tactic with real detection
      counts, `/api/mitre/:techId` detail with events/incidents/IOCs)
- [x] Auth: registration, login, logout, email verification, password reset
      (`/api/auth/*`) — bcrypt + constant-shaped failure responses (no account
      enumeration), rate-limited, DB-backed session revocation, forces re-login
      on all devices after a password reset
- [x] Incident management API + lifecycle state machine
      (`lib/incident-lifecycle.ts` — forward-only progression DETECTED→...→CLOSED,
      explicit re-open path, CLOSED terminal; `/api/incidents/*` CRUD, comments,
      event/IOC/MITRE linking, auto-generated `INC-YYYY-NNNN` refs, initial risk
      score computed on creation, real Notification rows fired on CRITICAL incidents)
- [x] Global threat map data + real-time layer:
  - `GET /api/threats/map` — real SecurityEvent rows from the last N hours,
    mapped to country centroids (`lib/geo.ts`), risk-scored per point
  - `GET /api/realtime/stream` — **Server-Sent Events**, not raw WebSockets
    (see rationale below), pushes `NEW_SECURITY_EVENT`, `NEW_INCIDENT`,
    `INCIDENT_STATUS_CHANGED`, `NEW_IOC`, `IDS_ALERT` as they happen
  - `lib/broadcaster.ts` — in-process pub/sub wired into event ingestion,
    incident creation/status-change, and IOC creation

  **Real-time architecture note:** Next.js API routes on Vercel don't hold a
  persistent socket the way a dedicated WebSocket server does, so this uses
  SSE (plain HTTP streaming) instead — it covers every server→client push
  this platform needs. The in-process broadcaster only fans out to clients
  on the *same* server instance; that's correct for local dev and a single
  long-running Node process, but a multi-instance Vercel deployment needs a
  shared backend (Redis pub/sub, Supabase Realtime, Pusher, Ably) dropped
  into `lib/broadcaster.ts` — the `publish()`/`subscribe()` call sites
  everywhere else don't change.
- [x] Dashboard UI (dark cyber / glassmorphism, per design brief) —
  `app/dashboard/page.tsx` assembling:
  - `SecurityRadar` — hero gauge, real score from `lib/security-score.ts`
    (weighted penalty per open incident), with the dashboard's one signature
    motion accent: a slow rotating radar sweep ("always scanning")
  - `StatusBar` — live counts (active incidents, critical threats,
    events/min, protected assets) straight from Postgres, never hardcoded
  - `LiveThreats` — real recent HIGH/CRITICAL events with risk band
  - `AttackTimeline` — merged, real chronological feed from SecurityEvent +
    AuditLog (no synthetic filler rows)
  - `GlobalThreatMap` — Leaflet (dark CARTO tiles) + `/api/threats/map` data,
    live-updated via the SSE stream, pulse animation on CRITICAL markers
  - `ModuleNav` — tiles for MITRE/IOC/IDS-IPS/SIEM/Threat Intel/Incidents,
    each showing a real live count
  - Typography: Space Grotesk (display) + Inter (body) + JetBrains Mono
    (data/labels) — reinforces the "console/telemetry" register
- [x] SENTINEL AI analyst (`lib/ai/*`, `POST /api/ai/analyze`) — LLM
      abstraction (`lib/ai/llm-client.ts`, provider-agnostic via
      `LLM_PROVIDER`/`LLM_API_KEY`/`LLM_MODEL`), grounded strictly in real DB
      data (`lib/ai/soc-context.ts` pulls incident counts by severity, top
      attack vectors, top source IPs, most-targeted assets, IOC stats,
      MITRE technique frequency — nothing hardcoded or simulated). The
      system prompt forbids the model from inventing figures outside that
      context, and the response includes the exact context JSON that
      grounded it, so an analyst can verify the answer isn't a black box.
      Rate-limited per user; returns 502 (not a fabricated answer) if the
      configured LLM provider is unreachable.
- [x] Analytics dashboards (`lib/analytics.ts`, `GET /api/analytics/overview`,
      `app/dashboard/analytics`) — attacks/hour (zero-filled buckets via
      `lib/time-buckets.ts`, unit-tested), attacks/day, incidents by severity,
      top source countries, top targeted assets, top MITRE techniques, IOC
      stats, and detection performance (avg incident resolution time computed
      from real `resolvedAt - createdAt`, not a guessed constant). Recharts,
      dark-themed, all data server-fetched from Postgres.
- [x] Admin panel + audit log viewer:
  - `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`,
    `POST /api/admin/users/:id/reset-password` — role assignment is capped by
    the acting admin's own rank (`canAssignRole()`, unit-tested — a SOC_ADMIN
    can't mint a SUPER_ADMIN), disabling a user kills their active sessions
    immediately, nobody can disable/delete their own account via this API
  - `GET /api/audit` + `app/dashboard/admin/audit` — filterable, paginated
    view over every AuditLog row already being written by every other module
  - `app/dashboard/admin/users` — table UI with inline role/status controls
- [ ] Full test suite / production build verification

## Architecture

```
sentinel-soc/
├── app/                # Next.js App Router: pages + API route handlers
│   └── api/
│       ├── events/         # SIEM event CRUD
│       └── ingestion/events # Bulk ingestion (Suricata EVE JSON, generic)
├── components/         # UI components (SOC dashboard, charts, map)
├── lib/                # Core logic: prisma client, auth/RBAC, risk engine,
│                        # ingestion normalizers
├── prisma/schema.prisma # Full relational data model
├── scripts/seed.ts      # Dev-only seed data (never run in production)
├── middleware.ts        # Edge-level session gate (deep RBAC in route handlers)
```

## Local setup

```bash
cp .env.example .env        # fill in DATABASE_URL (Postgres) and AUTH_SECRET
npm install
npx prisma migrate dev --name init
npm run seed                # dev-only sample data
npm run dev
```

## Environment variables

| Variable        | Purpose                                    |
|-----------------|---------------------------------------------|
| `DATABASE_URL`  | PostgreSQL connection string                |
| `AUTH_SECRET`   | JWT signing secret (never commit)           |
| `LLM_PROVIDER` / `LLM_API_KEY` / `LLM_MODEL` | SENTINEL AI backend, provider-agnostic |
| `MAP_API_KEY`   | Mapbox/Leaflet tile provider key            |

None of these are ever exposed to frontend code — they're read only in server
route handlers / server components.

## Security notes

- Passwords hashed with bcrypt (cost factor 12).
- All authorization decisions enforced server-side (`requireRole()` in
  `lib/auth.ts`); the frontend never gates access on its own.
- Security headers (CSP, X-Frame-Options, etc.) set globally in `next.config.ts`.
- Audit log (`AuditLog` model) records every sensitive action.
- `.env` is git-ignored; only `.env.example` is committed.

## Deployment (Vercel)

1. Push to GitHub.
2. Import the repo in Vercel.
3. Add environment variables in Vercel project settings (see table above).
4. Provision a Postgres database (Vercel Postgres, Neon, or Supabase) and set
   `DATABASE_URL`.
5. Vercel runs `npm run build`, which calls `prisma generate` before `next build`.

## Testing

```bash
npm run lint
npm run test
npm run build
```

## Roadmap

See the checklist above — next up is NextAuth wiring and the incident
management API, then the dashboard UI and threat map.
