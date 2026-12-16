# Interview Guides Hub — Public Read-Only API

All endpoints run on the `nodejs` runtime, return JSON in `{ data, meta? }` on success or `{ error: { code, message, details? } }` on failure, and return `405 METHOD_NOT_ALLOWED` for non-GET methods.

## Caching & Revalidation Tags

Public content routes set `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`.
`/api/health` and `/api/search` set `Cache-Control: no-store`.

| Tag | Helper | Invalidated By (Phase 7) |
| --- | --- | --- |
| `guides` | `revalidateGuide(slug)`, `revalidateAllContent()` | Guide create/update/delete/publish |
| `guide:<slug>` | `revalidateGuide(slug)`, `revalidateQuestion(id, slug)`, `revalidateCheatsheet(slug)` | Guide, section, question, or cheatsheet edit |
| `guide-questions:<slug>` | `revalidateGuide(slug)`, `revalidateQuestion(id, slug)` | Question create/update/delete/reorder |
| `question:<id>` | `revalidateQuestion(id, slug)` | Question update/delete/rollback |
| `cheatsheets:<guideSlug>` | `revalidateCheatsheet(slug)` | Cheatsheet create/update/delete |
| `tags` | `revalidateGuide(slug)`, `revalidateQuestion(id, slug)`, `revalidateAllContent()` | Tag or question tag changes |

---

## Endpoints

### `GET /api/health`
Returns server and MongoDB health without database details.
- **Success**: `{ "ok": true, "time": "2026-12-16T..." }`
- **Unavailable**: HTTP 503 with `{ "ok": false, "time": "2026-12-16T..." }`
- **Cache-Control**: `no-store`

### `GET /api/guides`
Returns published guides grouped by registry group, plus `comingSoon` draft guides.
- **Response**: `{ "data": { "groups": [{ "name": "JS and Frontend", "guides": [...] }], "comingSoon": [...] } }`

### `GET /api/guides/[slug]`
Returns a published guide with its ordered published sections (with `questionCount`) and `cheatsheetCount`.
- **Errors**: `404 NOT_FOUND` if missing or draft.

### `GET /api/guides/[slug]/sections`
Returns ordered published sections for a published guide.
- **Errors**: `404 NOT_FOUND` if guide is missing or draft.

### `GET /api/guides/[slug]/questions`
Returns paginated published questions for a guide, ordered by section order then question order.
- **Query Params**: `section` (slug), `difficulty` (`easy|medium|hard`), `tag`, `page` (default `1`), `limit` (default `20`, max `100`).
- **Response**: `{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 56, "totalPages": 3, "hasNext": true, "hasPrev": false } }`

### `GET /api/guides/[slug]/sections/[sectionSlug]/questions`
Returns all published questions for a single section (unpaginated, ordered).
- **Errors**: `404 NOT_FOUND` if guide or section is missing or draft.

### `GET /api/questions/[id]`
Returns a single published question with `guide`, `section`, `prevId`, and `nextId`.
- **Errors**: `400 VALIDATION_ERROR` for invalid ObjectId format; `404 NOT_FOUND` if missing or draft.

### `GET /api/guides/[slug]/cheatsheets`
Returns published cheatsheets for a guide.

### `GET /api/guides/[slug]/cheatsheets/[cheatsheetSlug]`
Returns a single published cheatsheet.
- **Errors**: `404 NOT_FOUND` if missing or draft.

### `GET /api/tags`
Returns tags with usage counts across published questions.
- **Query Params**: `guide` (optional guide slug).

### `GET /api/search`
Full-text search with `$text` + `textScore` and escaped-regex fallback when `< 5` hits.
- **Query Params**: `q` (optional, max 100 chars), `guide`, `section`, `difficulty` (`easy|medium|hard`), repeatable `tag`, `status` (`not-seen|learning|confident|revisit|bookmarked|has-note`), `type` (`all|questions|cheatsheets`), `page`, `limit`.
- **Response**: grouped `{ questions, cheatsheets, guides, meta }` results with snippets and match offsets.

### `GET /api/search/facets`
Returns tag usage counts and published sections for filter menus.
- **Query Params**: `guide` (optional guide slug).

---

## Authentication & User Endpoints

### `GET/POST /api/auth/[...nextauth]`
Auth.js v5 route handler for Google OAuth sign-in, callback, and session management (JWT strategy).

### `GET /api/me`
Returns the authenticated user's profile (`id`, `name`, `email`, `image`, `role`, `theme`).
- **Cache-Control**: `no-store`
- **Errors**: `401 UNAUTHORIZED` if not signed in.

### `PATCH /api/me/theme`
Updates the authenticated user's preferred theme (`paper`, `ink`, `terminal`, `sepia`).
- **Body**: `{ "theme": "ink" }`
- **Errors**: `400 VALIDATION_ERROR` for invalid theme; `401 UNAUTHORIZED` if not signed in.

### Server Guards (`src/server/lib/auth.js`)
- `getCurrentUser()`: returns session user or `null`.
- `requireUser()`: verifies session and re-checks the user in MongoDB; throws `401 UNAUTHORIZED`.
- `requireAdmin()`: calls `requireUser()` and verifies `role === "admin"` against MongoDB; throws `403 FORBIDDEN` otherwise.

### Role Rules & Protected Paths
- **Role assignment**: Evaluated on every Google sign-in. If `profile.email` matches `ADMIN_EMAIL` (case-insensitive) and `profile.email_verified` is `true`, `role` is `"admin"`, otherwise `"user"`.
- **Protected routes** (`src/proxy.js`):
  - `/admin/*`: requires `role === "admin"` (non-admins redirect to `/`).
  - `/dashboard`, `/bookmarks`, `/notes`, `/review`, `/plans`, `/stories`: require signed-in session (unauthenticated users redirect to `/signin?callbackUrl=<path>`).
