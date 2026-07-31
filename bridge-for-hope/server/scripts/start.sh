#!/bin/sh
# Container entrypoint: apply migrations, then start the API.
# Runs on every boot so any host (Render, Koyeb, Fly, plain Docker) gets its
# database schema applied without a platform-specific release hook. migrate
# deploy is idempotent — a no-op once migrations are already applied.
#
# DIRECT_URL is used only by the migration CLI. On a pooled database (Neon,
# Supabase) set it to the direct/unpooled string; otherwise it mirrors
# DATABASE_URL.
set -e
: "${DIRECT_URL:=$DATABASE_URL}"
export DIRECT_URL

echo "Applying database migrations..."
npx prisma migrate deploy

echo "Starting API..."
exec node src/index.js
