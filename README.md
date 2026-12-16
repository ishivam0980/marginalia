# Interview Guides Hub

An editorial-modern interview study platform for full-stack roles, built with Next.js, MongoDB and Auth.js.

## Features

- 29-guide library, markdown reader, cheatsheets and global search
- Google sign-in, bookmarks, notes, question status and progress
- Spaced repetition, practice modes, study plans and STAR stories
- Admin content editor, import/export and version history
- Installable PWA with offline guide saving

## Stack

- Next.js 16 App Router, React 19
- MongoDB and Mongoose
- Auth.js v5
- Tailwind CSS 4
- Zod, react-markdown, lowlight

## Local setup

```bash
npm install
cp .env.example .env.local
npm run db:indexes
npm run db:seed
npm run migrate:apply
npm run dev
```

Set all required environment variables in `.env.local`. Seed and migration require Atlas or a reachable MongoDB instance.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start local development |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | ESLint |
| `npm test` | Focused Vitest suite |
| `npm run format` | Prettier |
| `npm run icons` | Generate PWA icon assets |
| `npm run analyze` | Run bundle analysis |
| `npm run audit:content` | Audit source HTML |
| `npm run db:check` | Check MongoDB |
| `npm run db:indexes` | Sync Mongoose indexes |
| `npm run db:seed` | Seed guide registry |
| `npm run db:stats` | Print content counts |
| `npm run migrate:dry` | Preview HTML migration |
| `npm run migrate:apply` | Apply HTML migration |
| `npm run db:backup` | Export JSON backups |
| `npm run api:smoke` | Smoke test public API against a running server |

## Environment

| Name | Required | Where |
| --- | --- | --- |
| `MONGODB_URI` | Production and local data | MongoDB Atlas connection string |
| `AUTH_SECRET` | Production and sign-in | `openssl rand -base64 32` or Auth.js secret generator |
| `AUTH_GOOGLE_ID` | Sign-in | Google Cloud OAuth client |
| `AUTH_GOOGLE_SECRET` | Sign-in | Google Cloud OAuth client |
| `ADMIN_EMAIL` | Admin access | Google account email |
| `NEXT_PUBLIC_APP_URL` | Production/public URLs | Production origin |

## Architecture

Public content is read by server services from Server Components. Mutations use validated Server Actions. Public content Markdown is stored in MongoDB and rendered with react-markdown plus sanitization and highlighting. Revalidation helpers invalidate public content after admin changes.

## Folder overview

- `src/app`: App Router pages, API routes and metadata
- `src/components`: UI, reader, practice, plan and story components
- `src/models`: Mongoose schemas
- `src/server/services`: database services
- `src/server/actions`: authenticated mutations
- `src/server/validators`: Zod validation
- `scripts`: migration, backup and maintenance scripts
- `content-source`: read-only source HTML
