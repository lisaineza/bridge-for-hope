# Bridge for Hope — single production image.
# The API and the built React client are served from one origin, so this image
# contains both: /app/server (Express + Prisma) and /app/client/dist (Vite build).

# ---- 1. Build the client ----
FROM node:20-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
# API is served same-origin, so the client talks to a relative /api path.
ENV VITE_API_BASE_URL=""
RUN npm run build

# ---- 2. Install server deps and generate the Prisma client ----
FROM node:20-alpine AS server-build
# openssl is needed by Prisma's query engine on alpine (musl).
RUN apk add --no-cache openssl
WORKDIR /app/server
COPY server/package*.json ./
# Full install (incl. the prisma CLI) — the CLI runs migrations at release time.
RUN npm ci
COPY server/ ./
RUN npx prisma generate

# ---- 3. Runtime ----
FROM node:20-alpine AS runtime
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=server-build /app/server ./server
COPY --from=client-build /app/client/dist ./client/dist
WORKDIR /app/server
EXPOSE 8080
# Applies migrations, then starts the API. The host injects PORT (Render, Fly,
# etc.); the server reads it via process.env.PORT.
CMD ["sh", "scripts/start.sh"]
