---
title: repo-overview
type: note
permalink: main/brick/repo-overview
---

# Brick monorepo overview

Repo: get-brickkit/brick (checkout dir brick-4463f9439962). Bun workspace monorepo `brick-ts-monorepo`, TypeScript, Effect v4 (`effect`), Drizzle ORM 1.0 rc, Hono. Brick = typed backend framework (services, actions, CRUD, events, schedules, sockets, MCP, workflows, OpenAPI, typed client).

## Layout
- `packages/core` -> `@brickkit/core` (framework runtime; exports `.`, `./client`, `./tanstack-query`, `./testing`). Built with tsdown. See [[Brick core package map]].
- `packages/cli` -> `@brickkit/cli` (`brick` binary: dev/start/build/gen/db/events/schedules/add/new/lint, plus dev dashboard UI). See [[Brick cli package map]].
- `examples/{chat,booking,billing}` -> workspace example apps. See [[Brick examples map]].
- `www/` -> brickkit.dev website (TanStack Start + fumadocs). Docs are MDX in `www/content/docs/**` (sections: (docs) core concepts, cli, client, dashboard, guides, plugins; each has meta.json). Blog: `www/BLOG.md`, `www/src/lib/blog.ts`. Routes in `www/src/routes`, components `www/src/components`. Tests `www/test/*.test.ts(x)` check docs links/snippets/CLI reference/API reference.
- `scripts/` release.ts, release-notes.ts, check-examples.ts (runs in `bun run test`), test-shard.ts, published-packages.ts; each with `.test.ts`.
- `.github/workflows/ci.yml`, `publish-npm.yml`; `CONTRIBUTING.md`; lefthook git hooks.

## Commands (root package.json)
- `bun run check` = lint + format:check + build + typecheck + test
- `bun test --parallel packages scripts` then `scripts/check-examples.ts`
- lint: oxlint; format: oxfmt; typecheck: tsc (TypeScript 7)
- `check:www` builds then lints/type-checks/doc-checks www.

## Conventions
- Tests: `packages/*/test/*.test.ts` (bun test); `*.types.ts` files are type-level tests; `*.postgres.test.ts` need Postgres; `*-suite.ts`/`*-shared.ts`/`helpers.ts` are shared helpers.
- Source files are flat kebab-case in `packages/*/src`.

## Relations
- relates_to [[Brick core package map]]
- relates_to [[Brick cli package map]]
- relates_to [[Brick examples map]]
