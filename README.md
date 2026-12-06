# ByteForge Frontend

A modern web application built with **SolidJS**, **SolidStart**, and **TailwindCSS v4**.

## Tech Stack

- **SolidJS** - Reactive JavaScript framework
- **SolidStart** - Meta-framework for SolidJS (SSR, routing, etc.)
- **TailwindCSS v4** - Utility-first CSS framework
- **Vinxi** - Build tool and dev server

## Getting Started

Use Node.js 26.14.0 and pnpm 12.27.0 (also pinned in CI and Docker):

```bash
nvm install
nvm use
npm install --global --allow-scripts=pnpm pnpm@12.27.0
pnpm install --frozen-lockfile
```

The existing SolidStart/Vinxi framework remains in use. See [the modernization plan](docs/frontend-modernization-plan.md) for the baseline, outstanding advisory findings and migration decisions.

Run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── routes/          # File-based routing
├── components/      # Reusable components
├── app.tsx          # Root app component
└── app.css          # Global styles
```

## Building for Production

```bash
pnpm build
pnpm start
```
# byte-forge-frontend

## Code quality

Run `pnpm typecheck` for the native TypeScript 7 compiler and `pnpm typecheck:compat` for the TypeScript 6 compatibility compiler (retained for existing compiler-API tooling). Both are checked in CI.

Run `pnpm lint` for Oxlint and Solid 1 reactivity diagnostics. Any lint warning or error fails the command and CI. Run `pnpm test:run` for the unit suite; an empty suite is a failure. Vitest 5.1.2 provides `pnpm test:coverage` for coverage and `pnpm test:ui` for the local test UI. Do not suppress diagnostics merely to obtain a green check. The Solid 2 migration must review the plugin settings separately.
