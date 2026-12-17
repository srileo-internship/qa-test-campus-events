# syntax=docker/dockerfile:1
#
# Build:  docker build --build-arg COMMIT_SHA=$(git rev-parse HEAD) -t my-app .
# Run:    docker run --rm -p 3000:3000 --env-file .env my-app
# Check:  curl http://localhost:3000/health

ARG NODE_VERSION=22

# 1. Install dependencies exactly as package-lock.json records them.
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build the standalone server (next.config.ts sets output: "standalone").
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. Run as a non-root user with only what the server needs.
FROM node:${NODE_VERSION}-alpine AS runtime
WORKDIR /app
ARG COMMIT_SHA=unknown
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    COMMIT_SHA=${COMMIT_SHA}
RUN addgroup -S -g 1001 app && adduser -S -u 1001 -G app app
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "server.js"]
