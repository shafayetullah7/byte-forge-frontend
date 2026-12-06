FROM node:26.14.0-alpine AS build
WORKDIR /fixture
RUN npm install --global --allow-scripts=pnpm pnpm@12.27.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --strict-peer-dependencies
COPY . .
RUN pnpm build
FROM node:26.14.0-alpine
WORKDIR /fixture
COPY --from=build /fixture/dist ./dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3177
USER node
EXPOSE 3177
CMD ["node", "dist/server/node.js"]
