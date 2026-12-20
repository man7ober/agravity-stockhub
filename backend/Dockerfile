# Base stage
FROM node:20-alpine AS base
WORKDIR /app

# Dependencies stage (all dependencies for building)
FROM base AS deps
COPY package*.json ./
RUN npm ci

# Production dependencies stage
FROM base AS prod-deps
COPY package*.json ./
RUN npm ci --omit=dev

# Build stage
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Runner stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/package.json ./package.json

USER node

EXPOSE 5000

CMD ["node", "dist/app.js"]
