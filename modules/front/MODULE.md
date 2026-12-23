# front

Lint rules that fail the build, plus the test setup. This is the module with the most value: a rule that a tool enforces does not depend on the agent having read it.

- **Needs:** React, Vite, TypeScript, Biome **2.6 or newer** (the plugins use the JavaScript plugin API).
- **Installs:** `biome.json`, two Biome plugins, Vitest config and setup, `docs/frontend-conventions.md`, the `npm run ci` script.
- **Done when:** `npm run ci` passes in the front end folder, and a file with `useEffect` or a comment makes `npm run check` fail.

## What the rules do

| Rule | What fails the build |
| --- | --- |
| Effects only for external systems | Any `useEffect`, `useLayoutEffect`, `useInsertionEffect` (the plugin and the import ban) |
| No comments | Any comment in `src/**` and `e2e/**`, `biome-ignore` included |
| One place for `fetch` | `fetch` outside `src/lib/api.ts` |
| No `axios`, no `zustand` | The import |
| No native `<select>` | The element |
| No v8 `useReactTable` | The import |

Delete the rows your project does not want. Keep the effect and comment rules: they are the ones that stop an agent from copying old code.

## Steps

1. **Measure first.** Run `node tools/diagnose.mjs <project>`. It counts effects, comments, `fetch`, `axios` and `zustand` usages.
2. Copy `biome.json` and `biome-plugins/` to the front end folder. If a `biome.json` exists, merge: keep the project's formatter settings, add the `linter` rules, `overrides` and `plugins`. Check the Biome version (`npx biome --version`) is 2.6 or newer; upgrade first if not.
3. Run `npx biome check .` and read the list. **Fix every violation in this same change.** Do not add an exception to make it pass, because old code that stays is code the agent copies next time. The only allowed exceptions are legitimate uses (see "Legitimate effects").
4. Add the scripts to `package.json`: `"check": "biome check ."`, `"typecheck": "tsc -b"`, `"test": "vitest run"`, `"ci": "npm run check && npm run typecheck && npm run test && npm run build"`.
5. Install the test tools if missing: `npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @vitejs/plugin-react`. Copy `vitest.config.ts` and `test/setup.ts` (to `src/test/setup.ts`).
6. Copy `frontend-conventions.template.md` to `docs/frontend-conventions.md` and fill it in. Keep the "Rule enforcement" table honest: a rule nothing enforces is marked `prose`.
7. Run `npm run ci`. Commit: `chore(front): enforce the front end rules`.

## How to migrate an effect

| The effect does this | Do this instead |
| --- | --- |
| Copies props or state into other state | Compute the value while rendering |
| Reacts to a click or submit | Move the logic to the event handler or the mutation callbacks |
| Resets state when an id changes | Put `key={id}` on the component |
| Loads server data | Use a TanStack Query hook or the route loader |
| Adds a listener, a timer, focuses an element, reads storage | **Legitimate.** Keep it and list the file in the plugin's exclusions and in "Legitimate effects" |

## Legitimate effects

Listeners, timers, focus on mount, storage, and cleanup of those. List each file in `biome.json` under the plugin's `includes` with a `!` prefix and under an `overrides` entry that re-adds only the `react` import ban removal, and write one line about why in `docs/frontend-conventions.md`. New files get no exemption.
