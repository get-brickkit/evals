---
title: Brick core package map
type: note
permalink: main/brick/core-package-map
---

# Brick core package map (`packages/core/src`)

Public API barrel: `src/index.ts` (client entry `src/client/index.ts`, testing `src/testing.ts`, tanstack `src/client/tanstack-query.ts`). Tests in `packages/core/test`.

## Key files -> features
- `server.ts` `brick(options)` (line ~610): builds the BrickApp (Hono server, routes, docs, sockets, events, dashboard). `BrickOptions`: services, storage, events {listeners, schedules}, layer, etc.
- `service.ts` `defineService(name, {database, middleware, events})` -> returns service with `.action`, `.webhook`, `.tool`, `.events` builders.
- `action.ts` actions (stages, guards, `execute: function*`), `standalone.ts` `defineAction`, `handler.ts`, `routes.ts` (route IR, kebabCase), `access.ts`, `guard.ts`, `middleware.ts` `defineMiddleware`, `actor.ts` CurrentIdentity, `errors.ts` (BrickError, NotFound, Conflict...), `rate-limit.ts`, `cors.ts`, `body-limit.ts`.
- `crud/` (`index.ts` `crud()`, `where.ts`, `statement.ts`, `perform.ts`, `codec.ts`, `types.ts`) auto CRUD from tables.
- `resource.ts` `defineResource` (line ~840): resource + commands + children. `plugin*.ts`, `define-plugin.ts` `definePlugin`, `plugin-hooks.ts` plugin system.
- `db.ts` `defineDatabase` (sqlite/postgres), `db-schema.ts` `migrateDatabase`, `syncSchema`, FTS.
- `events/` : `catalog.ts` `defineEvents`, `emit.ts` `emitEvent`, `listener.ts` `defineListener`, `outbox.ts` outbox table, `dispatcher.ts`, `hub.ts` Events, `transaction.ts` `runInTransaction`/`onTransactionCommit`, `workflow.ts`.
- `schedules/` `schedule.ts` `defineSchedule`, `cron.ts`, `scheduler.ts`, `table.ts`.
- `patches/` data patches (`definePatch`, `runPatches`).
- `workflows.ts` (+`workflow-store.ts`, `workflow-runs.ts`) durable Workflow engine `workflowEngine(db)`.
- `socket*.ts`, `raw-socket.ts`, `socket-redis.ts` websockets/brokers.
- `webhook.ts`, `webhook-verifiers.ts` (`stripeSignature`, `hmacSignature`, `standardWebhooks`, `twilioSignature`).
- `tool.ts` `defineTool`, `mcp.ts` `createMcpHandler` (MCP tools).
- `openapi.ts` `generateOpenApiSpec`, `docs.ts` Scalar docs, `json-schema.ts`, `architecture.ts` `exportArchitecture`, `contract.ts`, `rpc.ts` `useService`.
- `secrets.ts` `defineSecret`, `storage.ts` (`defineStorage`, `memory`, `redis`), `file-storage.ts` (`s3`), `file-schema.ts` UploadedFile.
- `telemetry.ts`, `logger.ts`, `request-logger.ts`, `audit.ts`, `sensitive.ts`, `clock.ts`, `testing.ts`.
- `dashboard.ts`, `dashboard-identity.ts` dashboard auth/identity signing + MCP route.
- `client/` typed client: `http.ts`, `socket.ts`, `routes.ts`, `errors.ts`, `tanstack-query.ts`.
