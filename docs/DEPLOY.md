# Deployment

## MongoDB Atlas

1. Create an Atlas cluster in Mumbai if using `bom1`.
2. Create a database user with read/write access.
3. Network Access: add `0.0.0.0/0` for Vercel serverless IP variability. A paid private endpoint is safer but optional.
4. Copy the connection string and add the database name before the query string.

```text
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/interview-guides
```

## Google OAuth

1. Configure an OAuth consent screen.
2. Create a Web OAuth client.
3. Add local origins:
   - `http://localhost:3000`
4. Add production origins:
   - `https://YOUR-DOMAIN`
5. Add callbacks:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-DOMAIN/api/auth/callback/google`
6. Add preview callback origins only if OAuth login should work on Vercel preview deployments.

## Vercel

1. Import the GitHub repository.
2. Set `MONGODB_URI`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAIL` and `NEXT_PUBLIC_APP_URL`.
3. Set `AUTH_URL` too if the deployment host cannot be inferred reliably.
4. Deploy.

The region is configured in `vercel.json` as `bom1`. Change it in that file if Atlas moves.

## First-time production data

Run from a trusted local machine with the production URI set safely in `.env.local` or the shell.

```bash
npm run db:indexes
npm run db:seed
npm run migrate:apply
```

Sign in with `ADMIN_EMAIL`, then open `/admin`.

## Post-deploy checklist

- Sign in and sign out.
- Open a guide and mark a question.
- Complete a review.
- Create a note or story.
- Open the admin and publish a change.
- Confirm the public page updates.
- Install the PWA.
- Save and open a visited guide offline.

## Backups

```bash
npm run db:backup
npm run db:backup -- --with-user-data
```

Backups are written to git-ignored `backups/`. For recoverable production backups, enable an Atlas backup schedule. Atlas tools or `mongodump` are the restore path.

## Troubleshooting

- `redirect_uri_mismatch`: verify the exact Google callback origin.
- Mongo timeout or IP denied: verify credentials and Atlas network access.
- Missing `AUTH_SECRET`: set and redeploy it.
- CSP errors: verify the inline theme script hash and first-party asset origins.
- Stuck service worker: unregister it in browser application settings, clear site data and reload.
