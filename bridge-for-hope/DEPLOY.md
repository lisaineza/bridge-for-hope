# Deploying Bridge for Hope to Fly.io

This app deploys as a **single Fly app**: the Express API serves both `/api` and
the built React client from one HTTPS origin, backed by a Fly Postgres database.
Once deployed it is reachable from any device with internet at
`https://<your-app>.fly.dev`.

Everything in this repo (Dockerfile, `fly.toml`, release migration step, the API
serving the built client) has already been built and verified locally in the
production container. The steps below are the parts that need **your** Fly
account and credentials — run them from this `bridge-for-hope/` directory.

> Fly builds from your working directory, not from git — you do **not** need to
> push to GitHub to deploy. (If you want to keep these changes, commit them
> locally; pushing is optional and up to you.)

---

## 1. Install the Fly CLI (once)

PowerShell:

```powershell
iwr https://fly.io/install.ps1 -useb | iex
```

Then open a new terminal and confirm:

```bash
fly version
```

## 2. Sign in (creates the account if you don't have one)

```bash
fly auth signup   # or: fly auth login
```

This opens a browser. You'll add a payment card — Fly requires one even on the
free allowance; this small app fits comfortably in it.

## 3. Create the app

App names are globally unique, so pick your own (e.g. `bfh-lisa`). This also
writes the name into `fly.toml`:

```bash
fly launch --copy-config --no-deploy --name bfh-lisa --region jnb
```

If it asks about Postgres/Redis here, say **no** — the next step handles the DB
explicitly. If it asks to overwrite `fly.toml`, keep the existing one.

## 4. Create and attach Postgres

```bash
fly postgres create --name bfh-lisa-db --region jnb --initial-cluster-size 1 --vm-size shared-cpu-1x --volume-size 1
fly postgres attach bfh-lisa-db --app bfh-lisa
```

`attach` sets the `DATABASE_URL` secret on your app automatically. The release
step derives `DIRECT_URL` from it, so you don't set that.

## 5. Set the auth secret

Generate a long random value and store it as a secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```bash
fly secrets set JWT_SECRET=<paste-the-value-above> --app bfh-lisa
```

## 6. Deploy

```bash
fly deploy --app bfh-lisa
```

The release step runs `prisma migrate deploy` (creates the tables) before the
new version goes live. When it finishes:

```bash
fly open --app bfh-lisa
```

That URL works on any device. Health check: `https://<your-app>.fly.dev/api/health`.

## 7. (Optional) Load the demo accounts

The public app lets anyone register, but if you want the demo logins from the
README (password `BridgeDemo2026`), run the seed **once** against the fresh DB:

```bash
fly ssh console --app bfh-lisa --command "/bin/sh -c 'cd /app/server && node prisma/seed.js'"
```

> ⚠️ The seed **wipes and re-creates** all data. Only run it on an empty
> database, never after real donations exist.

---

## Going fully live (real payments and email)

The app deploys with `USE_MOCK_INTEGRATIONS=true` — donations and emails are
logged, not charged/sent — so the whole flow works before you have keys. When
you have real Flutterwave and SendGrid credentials:

```bash
fly secrets set \
  CLIENT_ORIGIN=https://bfh-lisa.fly.dev \
  USE_MOCK_INTEGRATIONS=false \
  FLW_PUBLIC_KEY=... FLW_SECRET_KEY=... FLW_ENCRYPTION_KEY=... FLW_WEBHOOK_HASH=... \
  SENDGRID_API_KEY=... SENDGRID_FROM_EMAIL=... \
  --app bfh-lisa
```

Point the Flutterwave webhook at `https://bfh-lisa.fly.dev/api/donations/webhook`
and use the same value for `FLW_WEBHOOK_HASH` as in the Flutterwave dashboard.

## Everyday commands

```bash
fly deploy --app bfh-lisa     # redeploy after code changes
fly logs --app bfh-lisa       # tail logs
fly status --app bfh-lisa     # machine + release status
fly secrets list --app bfh-lisa
```
