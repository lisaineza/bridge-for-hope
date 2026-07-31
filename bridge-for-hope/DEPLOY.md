# Deploying Bridge for Hope

The app deploys as **one service**: the Express API serves both `/api` and the
built React client from a single HTTPS origin, backed by a PostgreSQL database.
Once deployed it's reachable from any device with internet.

Everything in the repo (Dockerfile, startup migration step, the API serving the
built client) has been built and verified locally in the production container.

There are two paths below. **Use Render + Neon if you don't have a payment
card** — neither requires one. Fly.io is kept as an alternative for later.

---

## Path A — Render + Neon (no payment card) ✅ recommended

**Database on Neon, web service on Render. Both free, neither needs a card.**
Render deploys straight from your GitHub repo, so make sure this branch is
pushed first:

```bash
git push origin manual-deployment
```

### 1. Create the database on Neon

1. Go to <https://neon.tech> and sign up (GitHub login works, no card).
2. Create a project — call it `bridge-for-hope`, region **Europe (Frankfurt)**.
3. On the project dashboard, open **Connection Details**. You need two strings:
   - The **Pooled** connection string (host contains `-pooler`) → this is your
     `DATABASE_URL`.
   - The **Direct** connection string (no `-pooler`) → this is your `DIRECT_URL`.
   Copy both. Make sure each ends with `?sslmode=require`.

### 2. Create the web service on Render

1. Go to <https://render.com> and sign up (GitHub login, no card).
2. Authorise Render to access the `lisaineza/bridge-for-hope` repo.
3. Click **New → Blueprint**. Pick the repo and the `manual-deployment` branch.
   Render reads `render.yaml` and proposes the `bridge-for-hope` web service.
4. It will ask for the two values marked "set in dashboard":
   - `DATABASE_URL` → the **pooled** Neon string
   - `DIRECT_URL` → the **direct** Neon string
   Leave `CLIENT_ORIGIN` blank for now; you'll fill it in after the first deploy
   once you know the URL. `JWT_SECRET` is generated for you.
5. Click **Apply**. Render builds the Docker image and deploys. The container
   applies the database migrations on boot, then starts the API. First build
   takes a few minutes.

### 3. Finish up

- When it's live, Render shows a URL like `https://bridge-for-hope.onrender.com`.
  Open it — it works on any device.
- Set `CLIENT_ORIGIN` to that exact URL (service → **Environment**), then save.
  Render redeploys automatically.
- Health check: `https://<your-app>.onrender.com/api/health`.

> **Free-tier note:** the service sleeps after 15 minutes of inactivity. The
> first request after that takes ~30–60s to wake up, then it's fast again.

### 4. (Optional) Load the demo accounts

To get the README demo logins (password `BridgeDemo2026`), run the seed **once**
from Render's shell (service → **Shell** tab):

```bash
node prisma/seed.js
```

> ⚠️ The seed **wipes and re-creates** all data. Only run it on an empty
> database, never after real donations exist.

---

## Going fully live (real payments and email)

The app deploys with `USE_MOCK_INTEGRATIONS=true` — donations and emails are
logged, not charged/sent — so the whole flow works before you have keys. When
you have real Flutterwave and SendGrid credentials, add these env vars (Render:
service → **Environment**):

```
USE_MOCK_INTEGRATIONS=false
FLW_PUBLIC_KEY=...
FLW_SECRET_KEY=...
FLW_ENCRYPTION_KEY=...
FLW_WEBHOOK_HASH=...
SENDGRID_API_KEY=...
SENDGRID_FROM_EMAIL=...
```

Point the Flutterwave webhook at `https://<your-app>.onrender.com/api/donations/webhook`
and use the same value for `FLW_WEBHOOK_HASH` as in the Flutterwave dashboard.

---

## Path B — Fly.io (requires a payment card)

Fly needs a card on file even for the free allowance. If you get one later, the
repo already contains `fly.toml`. In the `bridge-for-hope/` directory:

```bash
iwr https://fly.io/install.ps1 -useb | iex     # install CLI (once)
fly auth login
fly launch --copy-config --no-deploy --name <unique-name> --region jnb
fly postgres create --name <unique-name>-db --region jnb --initial-cluster-size 1 --vm-size shared-cpu-1x --volume-size 1
fly postgres attach <unique-name>-db --app <unique-name>
fly secrets set JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") --app <unique-name>
fly deploy --app <unique-name>
```

The container applies migrations on boot, so no separate release step is needed.
