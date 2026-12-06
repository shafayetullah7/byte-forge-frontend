FROM node:26.14.0-alpine AS base

# Use the same native pnpm release as CI, without Corepack.
RUN npm install --global --allow-scripts=pnpm pnpm@12.27.0 && \
    test "$(node --version)" = v26.14.0 && test "$(pnpm --version)" = 12.27.0

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS development

RUN pnpm install --frozen-lockfile

COPY . .

CMD ["pnpm", "run", "dev"]

FROM base AS builder

ARG VITE_API_BASE_URL
ARG VITE_CLIENT_TIMEOUT
ARG VITE_SERVER_TIMEOUT

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_CLIENT_TIMEOUT=$VITE_CLIENT_TIMEOUT
ENV VITE_SERVER_TIMEOUT=$VITE_SERVER_TIMEOUT

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm run build

FROM base AS production

RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/.output ./.output

ENV NODE_ENV=production
ENV HOST=0.0.0.0

CMD ["pnpm", "run", "start"]
