FROM node:26.14.0-alpine AS base

# Use the same native pnpm release as CI, without Corepack.
RUN npm install --global --allow-scripts=pnpm pnpm@12.27.0 && \
    test "$(node --version)" = v26.14.0 && test "$(pnpm --version)" = 12.27.0

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS development

RUN pnpm install --frozen-lockfile

COPY . .

# Bind beyond the container loopback so the published port is reachable.
CMD ["pnpm", "run", "dev", "--host", "0.0.0.0"]

FROM base AS builder

ARG VITE_API_BASE_URL
ARG VITE_CLIENT_TIMEOUT
ARG VITE_SERVER_TIMEOUT
ARG VITE_SITE_URL
ARG VITE_APONIKA_REGISTER_URL
ARG VITE_OIDC_LOGIN_ENABLED
ARG VITE_FOUNDING_SHOP_SLUGS

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_CLIENT_TIMEOUT=$VITE_CLIENT_TIMEOUT
ENV VITE_SERVER_TIMEOUT=$VITE_SERVER_TIMEOUT
ENV VITE_SITE_URL=$VITE_SITE_URL
ENV VITE_APONIKA_REGISTER_URL=$VITE_APONIKA_REGISTER_URL
ENV VITE_OIDC_LOGIN_ENABLED=$VITE_OIDC_LOGIN_ENABLED
ENV VITE_FOUNDING_SHOP_SLUGS=$VITE_FOUNDING_SHOP_SLUGS

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm run build

FROM base AS production-dependencies

RUN pnpm install --frozen-lockfile --prod

FROM node:26.14.0-alpine AS production

WORKDIR /app
COPY --from=production-dependencies /app/package.json ./package.json
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

USER node
EXPOSE 3000
CMD ["node", "dist/server/node.js"]
