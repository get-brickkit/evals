---
title: Brick examples map
type: note
permalink: main/brick/examples-map
---

# Brick examples map (`examples/*`)

Each has `brick.config.ts` (entry `src/app.ts`, client output `_brick/contract.ts`, lint presets), `_brick/services.gen.ts` (generated), `drizzle/<service>/<ts>_name/snapshot.json` migrations, `test/`, `brick.example.json`.

## Canonical app layout (lint "layout" preset enforces it)
`src/app.ts` (default export `brick({...options, layer})`), `src/options.ts` (BrickOptions: services, storage, events), `src/secrets.ts` (defineSecret), then `src/services/<svc>/`:
- `<svc>.service.ts` (defineDatabase + defineService), `<svc>.events.ts` (defineEvents), `errors.ts`
- `actions/*.action.ts`, `listeners/*.listener.ts`, `schedules/*.schedule.ts`, `sockets/*.socket.ts`, `webhooks/*.webhook.ts`
- `tables/*.table.ts` (incl. `outbox.table.ts`, schedules table), `resources/<name>/<name>.resource.ts` + `.table.ts`

## Apps
- **chat**: rooms/messages; `actions/post-message.action.ts` (rate limit, runInTransaction + emitEvent), `history.action.ts`, `sockets/live.socket.ts`, `listeners/broadcast-message.listener.ts`, `schedules/prune-messages.schedule.ts`, `chatter.ts` middleware.
- **booking**: scheduling service; `book/cancel/availability` actions, `slots.ts`, listeners send-reminder (workflow/durable sleep) & audit-cancellation, host/event-type resources, `booking-app.ts` factory `bookingApp(email layer)`, `admin.ts`, `email.ts`.
- **billing**: Stripe; `webhooks/stripe.webhook.ts` (stripeSignature verify, emits paymentFailed), `stripe/record-subscription.ts`, `stripe-event.ts`, `get-subscription.action.ts`, `send-dunning-email.listener.ts`, `src/auth.ts`; multiple tests in `test/` (support.ts helper).
