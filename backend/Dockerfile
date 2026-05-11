FROM node:20-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app

# Build context is the repo root (set in docker-compose)
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --only=production

# Shared Prisma schema from repo root
COPY prisma ./prisma
RUN npx prisma generate

COPY backend/src ./src

EXPOSE 4000
CMD ["node", "src/index.js"]
