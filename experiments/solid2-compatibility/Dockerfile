FROM node:26.14.0-alpine AS dependencies
WORKDIR /fixture
RUN npm install --global --allow-scripts=pnpm pnpm@12.27.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM dependencies AS build
RUN pnpm install --frozen-lockfile --strict-peer-dependencies
COPY . .
RUN pnpm build

FROM dependencies AS production-dependencies
RUN pnpm install --prod --frozen-lockfile --strict-peer-dependencies

FROM node:26.14.0-alpine
WORKDIR /fixture
COPY --from=production-dependencies /fixture/package.json ./package.json
COPY --from=production-dependencies /fixture/node_modules ./node_modules
COPY --from=build /fixture/dist ./dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3177
USER node
EXPOSE 3177
CMD ["node", "dist/server/node.js"]
