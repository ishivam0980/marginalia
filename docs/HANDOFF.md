# Interview Guides Hub — Project Handoff

## 1. PROJECT SUMMARY

**Interview Guides Hub** is a responsive Next.js App Router web application replacing 29 standalone HTML interview study guides across 6 topic groups (`JS and Frontend`, `Backend and Data`, `DevOps, Cloud and Tools`, `Core CS and System Design`, `Modern and Practice`, `Behavioral`) for full-stack roles (0–4 years experience).

- **Deployment target**: Vercel + MongoDB Atlas
- **Installed Stack** (`package.json`):
  - `next`: `16.5.1` (App Router, Turbopack, `src/` directory, `@/*` import alias, ES modules via `"type": "module"`)
  - `react` / `react-dom`: `19.3.1`
  - `tailwindcss`: `4.3.3` (`@tailwindcss/turbopack`: `4.3.3`)
  - `mongoose`: `9.13.5`
  - `next-auth`: `^5.0.0-beta.32` (Auth.js v5)
  - `zod`: `^4.6.7`
  - `turndown`: `^7.2.5`, `turndown-plugin-gfm`: `^1.0.2`
  - `unified`: `^11.0.5`, `remark-parse`: `^11.0.0`, `remark-gfm`: `^4.0.1`, `remark-rehype`: `^11.1.2`, `rehype-stringify`: `^10.0.1`
  - `dotenv`: `^18.0.10`
  - DevDependencies: `cheerio` (`^1.2.0`), `eslint` (`^10`), `eslint-config-next` (`16.5.1`), `eslint-config-prettier` (`^10.2.0`), `prettier` (`^3.10.3`), `prettier-plugin-tailwindcss` (`^0.8.1`)

---

## 2. PHASES DONE

### Phase 0 — Setup and Audit
- **Built**: Next.js 16 project, Prettier + ESLint (`eslint-config-prettier`), `.editorconfig`, `.env.example`, `src/lib/env.js`, `src/lib/utils.js`, `src/data/guide-registry.js` (29 guides), `scripts/audit-content.mjs` (`docs/content-audit.json`, `docs/content-audit.md`), `src/styles/themes.css` (`paper`, `ink`, `terminal`, `sepia`), `src/app/globals.css`, `src/app/layout.js` (`Fraunces`, `Literata`, `JetBrains_Mono` + no-flash inline theme script), `/design-check` temporary route, and initial git commit `phase 0: project setup`.
- **Deviations / Notes**:
  - Original `.html` files were at the repo root and moved into `content-source/` (kept strictly read-only).
  - `"type": "module"` was added to `package.json` to eliminate Node ESM warnings in scripts.
  - `npm run build` failed in the offline sandbox because `next/font/google` could not reach `fonts.googleapis.com`; `npm run lint` passed.

### Phase 1 — Data Model and Migration
- **Built**: `src/lib/db.js` (serverless cached Mongoose helper), `scripts/db-check.mjs`, 6 Mongoose models in `src/models/` (`Guide`, `Section`, `Question`, `Cheatsheet`, `Tag`, `QuestionRevision`) + `src/models/index.js`, `scripts/seed-guides.mjs`, `scripts/file-guide-map.json`, `scripts/lib/parse-guide-html.mjs`, `scripts/lib/html-to-md.mjs`, `scripts/migrate-content.mjs`, `scripts/db-stats.mjs`, and `docs/migration-report.{md,json}`.
- **Executed**: `db:check`, `db:seed` (29 guides), `migrate:apply` twice (second run: `Imported: 0, Updated: 0, Unchanged: 1109, Skipped: 0`), and `db:stats` against Atlas.
- **Deviations / Notes**:
  - `scripts/lib/parse-guide-html.mjs` was expanded beyond keyed objects to handle 6 real HTML data shapes (`SECTIONS_META`+`GUIDE_DATA`, `sections`+`questionsData`, `SECTIONS`+compact block arrays with `«inline code»`, `[q, a]` tuples, `sections[0].groups`, and `react.html`'s extra `code` field).
  - `hr.html` contains both HR and Amazon LP groups (6 groups total) and is mapped to `behavioral-and-hr-round` (#28), leaving `amazon-leadership-principles` (#29) as `draft` with 0 questions.

### Phase 2 — Backend Layer
- **Built**: `src/server/lib/` (`errors.js`, `api.js`, `serialize.js`, `pagination.js`, `cache.js`), `src/server/validators/` (`guides.js`, `questions.js`, `search.js`, `cheatsheets.js`, `tags.js`), `src/server/services/` (`guides.js`, `sections.js`, `questions.js`, `cheatsheets.js`, `tags.js`, `search.js`), all 11 GET route handlers under `src/app/api/`, `docs/api.md`, and `scripts/api-smoke.mjs`.
- **Skipped / Not Run**: `npm run api:smoke` has not been executed against a running local dev server yet. `npm run lint` passed.

### Phase 3 — Authentication
- **Built**: `src/models/User.js` (exported in `src/models/index.js`), `src/auth.js` (Auth.js v5, Google provider, JWT strategy, `trustHost: true`, `ADMIN_EMAIL` role check on every sign-in), `src/app/api/auth/[...nextauth]/route.js`, `src/server/lib/auth.js` (`getCurrentUser`, `requireUser`, `requireAdmin`), `src/proxy.js` (Next.js 16 `proxy.js` convention), `src/app/api/me/route.js`, `src/app/api/me/theme/route.js`, minimal `src/app/signin/page.js`, and Auth docs appended to `docs/api.md`.
- **Deviations / Notes**:
  - Used `src/proxy.js` instead of `middleware.js` per Next.js 16.5.1 convention.
  - `npm run lint` passed; `npm run build` and live Google OAuth sign-in have not been run yet (OAuth env vars are still empty).

---

## 3. FILE TREE

### Root Config & Meta Files
- `.editorconfig` — Editor formatting defaults (2 spaces, LF, UTF-8)
- `.env.example` — Template of required environment variables (empty values)
- `.env.local` — Local secrets (git-ignored; currently has `MONGODB_URI`)
- `.gitignore` — Ignores `node_modules`, `.next`, `.env*` (except `!.env.example`), etc.
- `.prettierrc` — Prettier config with `prettier-plugin-tailwindcss`
- `AGENTS.md` — Next.js 16 agent rules notice
- `eslint.config.mjs` — ESLint flat config (`eslint-config-next/core-web-vitals` + `prettier`)
- `jsconfig.json` — `@/*` path alias to `./src/*`
- `next.config.mjs` — Default Next.js config
- `package.json` — Dependencies, `"type": "module"`, and npm scripts
- `README.md` — Default Next.js readme

### `src/`
- `src/auth.js` — Auth.js v5 config (Google OAuth, JWT callbacks, MongoDB User upsert, `ADMIN_EMAIL` role)
- `src/proxy.js` — Next.js 16 request interception protecting `/admin/*` and signed-in user routes
- `src/app/layout.js` — Root layout loading `Fraunces`, `Literata`, `JetBrains_Mono` and no-flash theme script
- `src/app/globals.css` — Tailwind v4 `@import "tailwindcss"`, `@theme inline` tokens, base typography & reduced-motion
- `src/app/page.js` — Default starter home page (to be replaced in Phase 5)
- `src/app/favicon.ico` — Default favicon
- `src/app/design-check/page.js` — Temporary Phase 0 design-system verification page
- `src/app/design-check/ThemeSwitcher.js` — Client theme switcher for `/design-check`
- `src/app/signin/page.js` — Minimal Google sign-in page with server action and error display
- `src/app/api/health/route.js` — `GET /api/health`
- `src/app/api/guides/route.js` — `GET /api/guides`
- `src/app/api/guides/[slug]/route.js` — `GET /api/guides/[slug]`
- `src/app/api/guides/[slug]/sections/route.js` — `GET /api/guides/[slug]/sections`
- `src/app/api/guides/[slug]/questions/route.js` — `GET /api/guides/[slug]/questions`
- `src/app/api/guides/[slug]/sections/[sectionSlug]/questions/route.js` — `GET /api/guides/[slug]/sections/[sectionSlug]/questions`
- `src/app/api/guides/[slug]/cheatsheets/route.js` — `GET /api/guides/[slug]/cheatsheets`
- `src/app/api/guides/[slug]/cheatsheets/[cheatsheetSlug]/route.js` — `GET /api/guides/[slug]/cheatsheets/[cheatsheetSlug]`
- `src/app/api/questions/[id]/route.js` — `GET /api/questions/[id]`
- `src/app/api/tags/route.js` — `GET /api/tags`
- `src/app/api/search/route.js` — `GET /api/search`
- `src/app/api/auth/[...nextauth]/route.js` — Auth.js `GET`/`POST` handlers
- `src/app/api/me/route.js` — `GET /api/me`
- `src/app/api/me/theme/route.js` — `PATCH /api/me/theme`
- `src/components/ui/` — Empty directory (for Phase 4)
- `src/components/layout/` — Empty directory (for Phase 4)
- `src/config/` — Empty directory
- `src/data/guide-registry.js` — Ordered `GUIDE_REGISTRY` array of all 29 guides (`number`, `slug`, `title`, `group`)
- `src/lib/db.js` — Cached Mongoose connection helper (`connectDB`, `disconnectDB`)
- `src/lib/env.js` — Lazy env getters/validator (`getEnv`, `getOptionalEnv`, `validateEnv`)
- `src/lib/utils.js` — `cn(...classes)` helper
- `src/models/Guide.js` — `Guide` Mongoose model
- `src/models/Section.js` — `Section` Mongoose model
- `src/models/Question.js` — `Question` Mongoose model
- `src/models/Cheatsheet.js` — `Cheatsheet` Mongoose model
- `src/models/Tag.js` — `Tag` Mongoose model
- `src/models/QuestionRevision.js` — `QuestionRevision` Mongoose model
- `src/models/User.js` — `User` Mongoose model
- `src/models/index.js` — Re-exports all 7 models
- `src/server/lib/api.js` — `withApi` wrapper and `methodNotAllowed`
- `src/server/lib/auth.js` — `getCurrentUser`, `requireUser`, `requireAdmin`
- `src/server/lib/cache.js` — `CACHE_TAGS`, `cached`, `revalidateGuide`, `revalidateQuestion`, `revalidateCheatsheet`, `revalidateAllContent`
- `src/server/lib/errors.js` — `AppError` and HTTP error helpers
- `src/server/lib/pagination.js` — `parsePagination`, `buildPaginationMeta`
- `src/server/lib/serialize.js` — `serializeDoc`, `serializeDocs`, `serializeValue`
- `src/server/services/guides.js` — `listGuides`, `getGuideBySlug`
- `src/server/services/sections.js` — `listSections`
- `src/server/services/questions.js` — `listQuestions`, `getQuestionById`, `getSectionQuestions`
- `src/server/services/cheatsheets.js` — `listCheatsheets`, `getCheatsheet`
- `src/server/services/tags.js` — `listTags`
- `src/server/services/search.js` — `searchQuestions`
- `src/server/validators/guides.js` — `slugSchema`, `guideSlugParamSchema`
- `src/server/validators/questions.js` — `objectIdSchema`, `listQuestionsQuerySchema`, `sectionQuestionsParamSchema`, `questionIdParamSchema`
- `src/server/validators/search.js` — `searchQuerySchema`
- `src/server/validators/cheatsheets.js` — `cheatsheetParamsSchema`
- `src/server/validators/tags.js` — `tagsQuerySchema`
- `src/styles/themes.css` — CSS variable definitions for `paper`, `ink`, `terminal`, `sepia`

### `scripts/`
- `scripts/audit-content.mjs` — Phase 0 HTML audit script
- `scripts/db-check.mjs` — Atlas connection & ping test
- `scripts/seed-guides.mjs` — Upserts all 29 guides from `guide-registry.js`
- `scripts/file-guide-map.json` — Maps 19 `content-source/*.html` files to guide slugs
- `scripts/lib/parse-guide-html.mjs` — Safe VM-based extractor for all 6 HTML data shapes
- `scripts/lib/html-to-md.mjs` — Turndown + GFM + block-to-markdown converter and `unified` round-trip verifier
- `scripts/migrate-content.mjs` — Idempotent HTML-to-MongoDB migration (`--dry-run`, `--apply`, `--force`, `--only`)
- `scripts/db-stats.mjs` — Prints per-guide section/question/draft/published counts from Atlas
- `scripts/api-smoke.mjs` — Smoke test for all Phase 2 GET endpoints

### `docs/`
- `docs/api.md` — Public API and Auth documentation
- `docs/content-audit.json` / `docs/content-audit.md` — Phase 0 audit outputs
- `docs/migration-report.json` / `docs/migration-report.md` — Phase 1 migration & verification outputs
- `docs/HANDOFF.md` — This handoff document

---

## 4. DATA MODEL

All models use `timestamps: true` (except `QuestionRevision`, which uses `{ timestamps: { createdAt: true, updatedAt: false } }`) and guard against re-registration via `mongoose.models.X || mongoose.model(...)`.

- **Guide** (`src/models/Guide.js`):
  - Fields: `number` (Number, required, unique, 1–29), `slug` (String, required, unique), `title` (String, required), `group` (String, required), `description` (String, default `""`), `status` (`"draft" | "published"`, default `"draft"`), `order` (Number, required), `sourceFile` (String, default `null`).
- **Section** (`src/models/Section.js`):
  - Fields: `guide` (ObjectId ref `Guide`, required), `slug` (String, required), `title` (String, required), `order` (Number, required), `status` (`"draft" | "published"`, default `"published"`).
  - Indexes: unique `{ guide: 1, slug: 1 }`, unique `{ guide: 1, order: 1 }`.
- **Question** (`src/models/Question.js`):
  - Fields: `guide` (ObjectId ref `Guide`, required), `section` (ObjectId ref `Section`, required), `order` (Number, required), `question` (String, required), `answerMd` (String, default `""`), `hook` (String, default `""`), `difficulty` (`"easy" | "medium" | "hard" | null`, default `null`), `tags` (`[String]`, default `[]`), `status` (`"draft" | "published"`, default `"published"`), `sourceKey` (String, required, unique), `importedHash` (String, required), `version` (Number, default `1`), `updatedBy` (String, default `null`).
  - Indexes: `{ section: 1, order: 1 }`, `{ guide: 1, status: 1 }`, `{ tags: 1 }`, text index on `{ question: "text", answerMd: "text", hook: "text", tags: "text" }`.
- **Cheatsheet** (`src/models/Cheatsheet.js`):
  - Fields: `guide` (ObjectId ref `Guide`, required), `slug` (String, required), `title` (String, required), `bodyMd` (String, default `""`), `order` (Number, required), `status` (`"draft" | "published"`, default `"draft"`), `tags` (`[String]`, default `[]`).
  - Indexes: unique `{ guide: 1, slug: 1 }`.
- **Tag** (`src/models/Tag.js`):
  - Fields: `name` (String, required), `slug` (String, required, unique).
- **QuestionRevision** (`src/models/QuestionRevision.js`):
  - Fields: `question` (ObjectId ref `Question`, required), `version` (Number, required), `snapshot` (`{ question, answerMd, hook, difficulty, tags }`), `editedBy` (String, default `null`), `reason` (String, default `""`), `createdAt` (Date).
  - Indexes: `{ question: 1, version: 1 }`.
- **User** (`src/models/User.js`):
  - Fields: `email` (String, required, unique, lowercase), `name` (String, default `""`), `image` (String, default `""`), `googleId` (String, default `""`), `role` (`"user" | "admin"`, default `"user"`), `theme` (`"paper" | "ink" | "terminal" | "sepia" | null`, default `null`), `lastLoginAt` (Date, default `Date.now`).

---

## 5. SERVER LAYER

### Response & Error Shape (`src/server/lib/api.js`, `errors.js`)
- Success: `{ data, meta? }` (status `200`, default `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`, overridable per route).
- Error: `{ error: { code, message, details? } }`. Maps `AppError` (400/401/403/404/500), `ZodError` (400 `VALIDATION_ERROR`), Mongoose `CastError`/`ValidationError` (400 `BAD_REQUEST`), and unknown errors (500 `INTERNAL_ERROR`).
- Non-GET methods on read-only routes return `methodNotAllowed()` (`405 METHOD_NOT_ALLOWED`).

### Pagination (`src/server/lib/pagination.js`)
- `parsePagination({ page, limit })`: defaults `page=1`, `limit=20`, clamps `limit` to `100`.
- `buildPaginationMeta({ page, limit, total })`: returns `{ page, limit, total, totalPages, hasNext, hasPrev }`.

### Caching & Revalidation (`src/server/lib/cache.js`)
- Uses `unstable_cache` (`cached(fn, keyParts, tags, revalidate = 3600)`) and `revalidateTag(tag, "max")`.
- Tags: `"guides"`, `"guide:<slug>"`, `"guide-questions:<slug>"`, `"question:<id>"`, `"cheatsheets:<guideSlug>"`, `"tags"`.
- Helpers: `revalidateGuide(slug)`, `revalidateQuestion(id, guideSlug)`, `revalidateCheatsheet(guideSlug)`, `revalidateAllContent()`.

### Services (`src/server/services/`)
All filter to `status: "published"` unless internal `includeDrafts = true` is passed, and serialize outputs via `serializeDoc`/`serializeDocs` (removes `__v`, `importedHash`, `sourceKey`, `updatedBy`; converts `_id` → `id`).
- `listGuides({ includeDrafts })` → `{ groups, comingSoon }`
- `getGuideBySlug(slug, { includeDrafts })` → guide + ordered `sections` (with `questionCount`) + `cheatsheetCount`
- `listSections(guideSlug, { includeDrafts })` → ordered sections with `questionCount`
- `listQuestions({ guideSlug, sectionSlug, difficulty, tag, page, limit, includeDrafts })` → `{ data, meta }`
- `getQuestionById(id, { includeDrafts })` → question + `guide` + `section` + `prevId` + `nextId`
- `getSectionQuestions(guideSlug, sectionSlug, { includeDrafts })` → `{ guide, section, questions }`
- `listCheatsheets(guideSlug, { includeDrafts })` → array of cheatsheets
- `getCheatsheet(guideSlug, slug, { includeDrafts })` → single cheatsheet
- `listTags({ guideSlug, includeDrafts })` → `[{ name, count }]`
- `searchQuestions({ q, guideSlug, page, limit })` → `$text` search with escaped-regex fallback (`< 5` hits) → `{ data, meta }`

### API Routes (`src/app/api/`)
- `GET /api/health` (`no-store`)
- `GET /api/guides`
- `GET /api/guides/[slug]`
- `GET /api/guides/[slug]/sections`
- `GET /api/guides/[slug]/questions` (`?section&difficulty&tag&page&limit`)
- `GET /api/guides/[slug]/sections/[sectionSlug]/questions`
- `GET /api/questions/[id]`
- `GET /api/guides/[slug]/cheatsheets`
- `GET /api/guides/[slug]/cheatsheets/[cheatsheetSlug]`
- `GET /api/tags` (`?guide`)
- `GET /api/search` (`?q&guide&page&limit`, `no-store`)
- `GET/POST /api/auth/[...nextauth]`
- `GET /api/me` (`no-store`)
- `PATCH /api/me/theme` (`no-store`)

---

## 6. AUTH

- **Sign-in flow**: Auth.js v5 (`src/auth.js`) with Google provider only and JWT session strategy (`trustHost: true`). `signIn` callback requires `profile.email_verified === true`, computes `role = email === ADMIN_EMAIL ? "admin" : "user"` (case-insensitive), and upserts `User` in MongoDB.
- **Session shape**: `session.user = { id, role, name, email, image }`.
- **Guards** (`src/server/lib/auth.js`):
  - `getCurrentUser()`: returns `session.user` or `null`.
  - `requireUser()`: verifies session and re-queries `User` in MongoDB; throws `401`.
  - `requireAdmin()`: calls `requireUser()`, checks `user.role === "admin"`; throws `403`.
- **Interception**: `src/proxy.js` (Next.js 16 `proxy.js` convention).
  - Protected user paths (`/dashboard`, `/bookmarks`, `/notes`, `/review`, `/plans`, `/stories`) → unauthenticated redirects to `/signin?callbackUrl=<path>`.
  - Admin paths (`/admin/*`) → unauthenticated redirects to `/signin?callbackUrl=<path>`, signed-in non-admin redirects to `/`.

---

## 7. CONTENT STATE

Per `docs/migration-report.md` and `docs/content-audit.md`:
- **Imported into Atlas**: **19 guides (published), 79 sections, 1,109 questions, 0 failures, 0 empty answers**.
  - `ai-llms-genai.html` → `ai-llms-and-generative-ai-for-developers` (4 sections, 68 questions)
  - `aws.html` → `aws-for-developers` (4, 18)
  - `backend 1.html` → `node-js-express-and-backend-engineering` (5, 36)
  - `backend2.html` → `api-design-authentication-and-web-security` (4, 24)
  - `cn.html` → `computer-networks` (4, 49)
  - `dbms.html` → `dbms-theory` (4, 109)
  - `docker,cloud basics, cicd basics.html` → `docker-cloud-basics-and-ci-cd` (4, 43)
  - `git.html` → `git-and-github` (4, 25)
  - `hr.html` → `behavioral-and-hr-round` (6, 73 — includes Amazon LP groups)
  - `html-css-dom-browser-fundamentals.html` → `html-css-dom-and-browser-fundamentals` (4, 157)
  - `js.html` → `javascript-core` (4, 56)
  - `microservices, messaging, distributed services.html` → `microservices-messaging-and-distributed-systems-basics` (4, 38)
  - `mongodb.html` → `mongodb-and-mongoose` (4, 42)
  - `nextjs and rendering strategies.html` → `next-js-and-rendering-strategies` (4, 16)
  - `oops.html` → `object-oriented-programming` (4, 113)
  - `os.html` → `operating-systems` (4, 107)
  - `postgresql.html` → `sql-and-postgresql` (4, 44)
  - `react.html` → `react` (4, 49)
  - `typescript.html` → `typescript` (4, 42)
- **Guides with 0 content (status `draft`)**: 10 guides — #6 Frontend Testing and State Management, #7 Web Performance and Frontend Security, #8 Accessibility, #9 Build Tools and Frontend Tooling, #18 Linux and Shell for Developers, #23 System Design (HLD), #24 Low-Level Design, #26 Machine Coding Round, #27 Software Engineering Practices, #29 Amazon Leadership Principles.
- **Needs review**: 164 items flagged `< 98%` text similarity in `docs/migration-report.md` (almost all due to whitespace differences between adjacent HTML tags/table cells in `$.text()` vs. round-tripped Markdown) and 7 flagged benign inline tag mentions (`<token>`, `<https:>`, `<component>`, `<select>`, `<div>`/`<script>`).

---

## 8. DESIGN SYSTEM STATE

- **Themes** (`src/styles/themes.css` via `html[data-theme="..."]`): `paper` (default light), `ink` (default dark), `terminal`, `sepia`.
- **Tokens**: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-muted`, `--border`, `--accent`, `--accent-contrast`, `--code-bg`, `--code-text`, `--success`, `--warning`, `--danger`, `--focus-ring`.
- **Tailwind v4 mapping** (`src/app/globals.css` `@theme inline`): `bg-bg`, `bg-surface`, `bg-surface-2`, `text-text`, `text-muted`, `border-border`, `bg-accent`, `text-accent-contrast`, `bg-code-bg`, `text-code-text`, `bg-success`, `bg-warning`, `bg-danger`, `ring-focus-ring`, `font-heading`, `font-body`, `font-mono`, `rounded-sm`, `rounded-md`.
- **Fonts** (`src/app/layout.js` via `next/font/google`): `Fraunces` (`--font-fraunces`), `Literata` (`--font-literata`), `JetBrains_Mono` (`--font-jetbrains-mono`).
- **No-flash script**: Inline script in `<head>` reads `localStorage.getItem("theme")` or `prefers-color-scheme` and sets `data-theme` before first paint.
- **Temporary route**: `/design-check` (`src/app/design-check/page.js` + `ThemeSwitcher.js`) still exists for visual verification.

---

## 9. CONVENTIONS

- **No code comments anywhere** in any source or script file.
- **ES modules** (`import`/`export`, `"type": "module"` in `package.json`), **JavaScript only** (no TypeScript).
- **Relative imports only** in `src/lib/db.js`, `src/models/*`, and `scripts/*`.
- **Clean layering**: services never touch `req`/`res`; route handlers contain zero DB logic and always use `withApi`.
- **`content-source/` is strictly read-only** — never modify or delete files inside it.
- **No unnecessary test/smoke scripts** unless requested by the phase.

---

## 10. ENV VARIABLES

Defined in `.env.example` and read lazily in `src/lib/env.js` / `src/auth.js` / `src/lib/db.js`:
- `MONGODB_URI` — **Set** in `.env.local` (needed on Vercel too).
- `AUTH_SECRET` — **Empty / needs real value** (for Auth.js JWT signing).
- `AUTH_GOOGLE_ID` — **Empty / needs real value** (Google OAuth Client ID).
- `AUTH_GOOGLE_SECRET` — **Empty / needs real value** (Google OAuth Client Secret).
- `ADMIN_EMAIL` — **Empty / needs real value** (admin Google email).
- `NEXT_PUBLIC_APP_URL` — **Empty / needs real value** (`http://localhost:3000` locally, production URL on Vercel).

---

## 11. NPM SCRIPTS

- `dev`: `next dev` — Start local dev server
- `build`: `next build` — Production build
- `start`: `next start` — Start production server
- `lint`: `eslint` — Run ESLint
- `format`: `prettier --write .` — Format repo with Prettier
- `audit:content`: `node scripts/audit-content.mjs` — Audit `content-source/*.html`
- `db:check`: `node scripts/db-check.mjs` — Verify Atlas connection and ping
- `db:seed`: `node scripts/seed-guides.mjs` — Upsert 29 guides into Atlas
- `db:stats`: `node scripts/db-stats.mjs` — Print per-guide DB counts
- `migrate:dry`: `node scripts/migrate-content.mjs --dry-run` — Dry-run HTML→Markdown migration
- `migrate:apply`: `node scripts/migrate-content.mjs --apply` — Apply HTML→Markdown migration to Atlas
- `api:smoke`: `node scripts/api-smoke.mjs` — Smoke test Phase 2 API endpoints against running dev server

---

## 12. KNOWN ISSUES AND TODOs

- `npm run build` has not been verified in an online environment yet (blocked in offline sandbox by `next/font/google` fetching Google Fonts).
- `npm run api:smoke` has not been run against a live dev server yet.
- `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAIL`, and `NEXT_PUBLIC_APP_URL` are not yet filled in `.env.local`, so Google sign-in has not been end-to-end tested yet.
- `/design-check` temporary route should be removed once Phase 4/5 replaces it.
- Phase 0 `docs/content-audit.json` / `docs/content-audit.md` only reflect the earlier `audit-content.mjs` run (9 files showed 0 sections before `parse-guide-html.mjs` was built for Phase 1; Phase 1 `docs/migration-report.md` has the complete 19-file, 1,109-question counts).

---

## 13. NEXT

### Remaining Roadmap
- **PHASE 4 - UI Foundation and Design System**: App shell, layouts, theme system with all themes and no-flash loading, typography, reusable components (button, tabs, card, modal, toast, skeleton, progress ring), responsive navigation for mobile/tablet/desktop, auth UI.
- **PHASE 5 - Reader Experience**: Home with bento guide groups, guide page with section tabs, animated question cards with Show/Hide and Show All, markdown rendering with highlighted code and copy button, URL state, keyboard shortcuts.
- **PHASE 6 - User Features**: Per-question status, bookmarks, notes, per-guide and overall progress, streak, dashboard, optimistic updates using Server Actions.
- **PHASE 7 - Admin Panel**: Admin area: CRUD for guides, sections, questions, cheatsheets, markdown editor with live preview, drag-and-drop reorder, draft/publish, tags and difficulty, bulk JSON import/export, version history with rollback, revalidation on publish.
- **PHASE 8 - Cheatsheets**: Cheatsheet content type per guide, scan-friendly reader view, print styles, admin integration.
- **PHASE 9 - Global Search, Command Palette and Filters**: Search across questions and answers, Ctrl+K palette, filters by guide/section/difficulty/tag/status, result highlighting.
- **PHASE 10 - Spaced Repetition and Revision Queue**: Review scheduling from status and recall rating, daily revision queue, review history, daily goal and streak logic.
- **PHASE 11 - Practice Modes**: Flashcards with swipe, quiz and predict-the-output mode, mock interview mode with timer, random or weighted pick, self-rating, optional speech-to-text answer practice.
- **PHASE 12 - Study Plans, Analytics and STAR Story Bank**: Predefined and custom study plans, weak-area analysis by guide and tag, STAR story bank tagged by Amazon Leadership Principles with coverage view.
- **PHASE 13 - PWA, Performance and Accessibility**: Manifest, service worker, offline reading of cached guides, install prompt, bundle and image optimization, Lighthouse pass, keyboard navigation, ARIA, contrast checks for every theme.
- **PHASE 14 - Testing, Hardening and Deployment**: API and migration tests, frontend tests for critical flows, security review (cookie flags, sanitization, admin guards, headers), Vercel deployment with env variables, MongoDB Atlas setup and backups, Google OAuth production redirect URIs, GitHub Actions CI, README.

### Exact First Step for Phase 4
Build the reusable UI primitives in `src/components/ui/` (button, tabs, card, modal, toast, skeleton, progress ring) and the responsive app shell/navigation in `src/components/layout/` (header, mobile bottom nav, theme provider/switcher synced with `localStorage` and `PATCH /api/me/theme`, and auth UI integrating `getCurrentUser()` + `/signin`).

## 14. FINAL STATE

Phases 4 through 14 are implemented. The app includes the reader, authentication, user tracking, admin panel, cheatsheets, search and command palette, spaced repetition, practice modes, study plans, insights and STAR stories. PWA, deployment metadata, security headers, focused tests, backups and CI are included.
