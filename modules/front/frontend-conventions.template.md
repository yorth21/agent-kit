# Frontend conventions

Rules for anyone, human or agent, changing the front end. Keep it short; a rule that a tool enforces goes in the table at the end, not in prose.

## Structure

- `src/api/generated`: the API client, generated from the OpenAPI document. Never edited by hand.
- `src/lib/api.ts`: the only place that calls `fetch`.
- `src/components/ui`: shadcn components. Not edited by hand.
- `src/features/<feature>`: one folder per screen or domain.
- `e2e/`: Playwright specs and `support/` helpers.

## Commands (run from the front end folder)

| Command | What it does |
| --- | --- |
| `npm run check` | Biome: lint, format and the plugins. The gate. |
| `npm run typecheck` | TypeScript. |
| `npm test` | Vitest. |
| `npm run ci` | check, typecheck, test, build. |
| `npm run e2e` | Playwright, both viewports. |

## Rules

- Server state is TanStack Query. No client-side global store.
- Forms use react-hook-form with a zod schema.
- API types come from `src/api/generated`, never written by hand.
- Effects only synchronize with an external system (listeners, timers, focus, storage). Everything else is derived while rendering, run in handlers, or loaded in the route loader.
- Every UI slice has a Playwright geometry assertion at both viewports.

## Testing budget and fast loop

Tests prove wiring, not what a shared piece already proves.

- **Per screen:** its columns, its filters, its error keys. Do not retest shared components.
- **Backend endpoint:** only what the endpoint adds (sort whitelist, filters, scoping by user, error keys).
- **E2E:** one spec per screen with a few tests: geometry at both viewports, one URL-driven flow, one role difference.
- **While iterating:** `npx vitest related <files>`, `npx tsc -b`, `npx biome check .`.
- **Once before closing:** the whole vitest suite, then the e2e spec on the published or built app.

## Rule enforcement

A rule that nothing enforces depends on the agent having read it. When a correction is needed twice, turn it into a check (a Biome rule whose message names the replacement, a type, or a test) and add a row here.

| Rule | Enforced by | State |
| --- | --- | --- |
| No native `<select>` | Biome `noRestrictedElements` | enforced |
| `fetch` only in `src/lib/api.ts` | Biome `noRestrictedGlobals` | enforced |
| No `axios`, no `zustand` | Biome `noRestrictedImports` | enforced |
| Effects only for external systems | Biome plugin `no-use-effect.grit` and `noRestrictedImports` on `react` | enforced |
| No code comments | Biome plugin `no-comments.js` | enforced |
| Forms use react-hook-form with zod | nothing | prose |
| API types come from `src/api/generated` | nothing | prose |
