# InternshipOS

> A claimed skill is not the same as demonstrated skill.

**Live Demo:** https://internship-os-weld.vercel.app  
**Recruiter Demo (no login):** https://internship-os-weld.vercel.app/demo  
**API Health:** https://internship-os-api-production.up.railway.app/health

InternshipOS is an evidence-based internship readiness platform for 1st–3rd year college students. Students submit structured factual evidence (projects, GitHub repositories, hackathons, certificates, and coursework), receive a transparent deterministic readiness assessment against locked target-role frameworks, identify priority skill gaps, and track concrete progress over time.

Recruiters and visitors can explore the full read-only demo at `/demo` without creating an account.

---

## Architecture

Modular-monolith monorepo implementing the specifications in `docs/`:

- **`packages/shared-types`** — Shared TypeScript DTOs, enums, and Rubric v1 answer types
- **`packages/config`** — Canonical `ScoringConfig` v1 defaults, locked `mvp-1` role-skill framework (`ADR-027`), and rubric point tables
- **`packages/readiness-engine`** — Pure, isolated, deterministic scoring engine (zero Express, Prisma, HTTP, or system-clock dependency)
- **`apps/api`** — Express + TypeScript + Prisma + Zod + Argon2id + JWT REST API with owner-scoped IDOR prevention and immutable snapshot persistence
- **`apps/web`** — React + TypeScript + Vite + TailwindCSS frontend implementing **The Mark** design system (`docs/DESIGN_SYSTEM.md`), including a lazy-loaded, scroll-driven 3D brushed-brass verification seal on the marketing hero

---

## Core Scoring Model

```
EvidenceScore = (0.6 × PracticalDepth + 0.4 × Quality) × RecencyMultiplier
ArtifactScore = max(EvidenceScore across Evidence rows sharing an ArtifactKey)
SkillScore    = min(100, max(0, round(S_practical + S_cert)))
```

- **Supporting practical threshold:** artifacts below `50%` of `P1` contribute `0`.
- **Diminishing returns:** `P1 (1.00)`, `P2 (0.10)`, `P3 (0.05)`, `P4+ (0.02)`.
- **Bounded certificates:** capped at `40` standalone, or `5` when practical evidence exists.
- **CORE gate:** if any `CORE` skill scores `< 40`, overall readiness tier cannot exceed `Needs Work`.
- **Immutable history:** `ReadinessAssessment`, `SkillAssessment`, `SkillAssessmentEvidence`, and `ScoringConfig` rows are protected by PostgreSQL `BEFORE UPDATE` / `BEFORE DELETE` triggers.

---

## Target Roles (`frameworkVersion = mvp-1`)

- Software Engineer Intern
- Backend Developer Intern
- Frontend Developer Intern
- Data Analyst Intern

---

## Local Development

### Prerequisites
- Node.js `>= 20`
- Docker (or a local PostgreSQL 16 instance)

### Setup

```bash
# 1. Install workspace dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start PostgreSQL (database only)
docker compose up -d db

# 4. Generate Prisma client, apply migrations, and seed reference + demo data
npx prisma generate
npx prisma migrate deploy
npm run db:seed

# 5. Start API (port 4000) and Web (port 5173)
npm run dev:api
npm run dev:web
```

### Verification Commands

```bash
npm run build        # Build shared-types, config, readiness-engine, api, and web
npm run test:engine  # Pure readiness engine unit & regression tests
npm run test:api     # URL normalizer, Rubric v1, and Express Supertest suite
npm run test:web     # React Testing Library component tests
```

---

## Documentation

Protected product and architecture contracts live in `docs/`:
- `00-PRD.md` · `01-RULES.md` · `02-PHASES.md` · `03-MEMORY.md`
- `ARCHITECTURE.md` · `DOMAIN_MODEL.md` · `SCORING_MODEL.md` · `API_SPEC.md`
- `DECISIONS.md` · `DESIGN_SYSTEM.md`

Deployment instructions for Render, Railway, Neon/Supabase, and Vercel are documented in [DEPLOYMENT.md](./DEPLOYMENT.md).

## License

MIT — see [LICENSE](./LICENSE).
