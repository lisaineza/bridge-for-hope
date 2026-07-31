#!/bin/sh
# Fly.io release step — runs before new code takes traffic.
# schema.prisma references DIRECT_URL (used only by the migration CLI). Fly's
# Postgres attach only sets DATABASE_URL, so mirror it here when DIRECT_URL is
# unset. A pooled setup (Neon/Supabase) can still provide a real DIRECT_URL.
set -e
: "${DIRECT_URL:=$DATABASE_URL}"
export DIRECT_URL
npx prisma migrate deploy
