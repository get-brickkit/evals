---
title: Brick cli package map
type: note
permalink: main/brick/cli-package-map
---

# Brick cli package map (`packages/cli`)

Bin `brick` -> `src/bin.ts`; Effect CLI command tree in `src/cli.ts` (exports CLI_VERSION; wires commands). Tests in `packages/cli/test` (e.g. `cli.test.ts`, `cli-golden.test.ts`).

## src files -> features
- `config.ts` `defineConfig` (brick.config.ts: entry, client.output, lint presets, dev port, dashboard), ports/defaults.
- `runner.ts` `devServer` (l.167), `prodServer` (l.58), worker; `serve.ts`, `dev-*.ts` (dev supervisor, worker, telemetry, history, reporter, inspector, docs, dashboard).
- `build.ts` `buildApplication`; `manifest.ts` service manifest; `app-entry.ts` loads BrickApp.
- `client-contract.ts`, `client-contract-file.ts` `writeClientContract` (`brick gen` -> `_brick/contract.ts`; services.gen.ts).
- `new.ts` `createApp` (`brick new`, templates sqlite/postgres, TEMPLATES/DATABASES); `add.ts` `planAdd`/`applyAdd` + `add-templates.ts`, `source-edit.ts` (`brick add action|listener|...` edits source).
- `db.ts` `runDbCommand` (drizzle-kit migrations), `events.ts`, `schedules.ts` subcommands.
- `lint.ts` `runLint` + `lint/` (oxlint.ts, eslint.ts plugins, presets.ts, rules/checks.ts, rules/layout.ts enforce file layout).
- `vite.ts` vite plugin; `mcp-handler.ts`, `dashboard-mcp*.ts` MCP tools for agents; `production-dashboard.ts`, `dashboard-*.ts` host/access/protocol/extension.
- `templates/` scaffolds: `base` (todos service w/ resource, command, action, listener), `sqlite`, `postgres`, `agent` (AGENTS.md, CLAUDE.md, .mcp.json).
- `dashboard/` browser dashboard UI source (main.ts, app.ts, api.ts, logs.ts, events.ts, workflows.ts, schedules.ts, graph.ts, docs-*.ts); built via `scripts/build-dashboard.ts` + `tsdown.dashboard.config.ts` into `dashboard-dist`.
