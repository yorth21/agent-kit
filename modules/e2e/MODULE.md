# e2e

Playwright specs that run at two screen sizes and check the layout, not only the behavior.

- **Needs:** the front end module, `@playwright/test`, an app you can start (or publish) with test data.
- **Installs:** `playwright.config.ts`, `e2e/global-setup.ts`, `e2e/support/geometry.ts`, a self-test of the geometry helpers.
- **Done when:** `npx playwright test` is green on both projects (1280x720 and 1440x900).

## Why two viewports and geometry

Most layout bugs are not logic bugs. A badge clipped by its parent, two columns not aligned, a page that scrolls sideways: a normal assertion misses all of them. The helpers in `support/geometry.ts` check positions and sizes, and `geometry-helpers.spec.ts` proves each helper rejects the known defect.

## Steps

1. `npm i -D @playwright/test` and `npx playwright install chromium`.
2. Copy `playwright.config.ts` to the front end folder and `e2e/` content to `e2e/`. Move `geometry-helpers.spec.ts` to `e2e/`.
3. Put your test data setup in `e2e/global-setup.ts` and in `e2e/support/` (one helper to create and clean test data, always with a recognizable prefix such as `e2e.`).
4. The second viewport (1440x900) runs **only** the specs whose file name contains `geometry` (`geometry*.spec.ts`), to keep the suite fast. Put the layout checks of a screen in `<screen>-geometry.spec.ts`; a layout check in any other file runs at 1280x720 only. Change `testMatch` in the config if you want a different rule.
5. Write one spec per screen with a few tests: geometry at both viewports, one flow driven by the URL, one difference by role. A table-heavy screen does not need a geometry check that depends on the table filling the height.
6. Run it against the app as users get it (published or built), not only the dev server: `E2E_BASE_URL=http://localhost:<port> npx playwright test`.
7. Add `"e2e": "playwright test"` to `package.json`. Commit: `test(e2e): two viewport geometry gate`.

## Rules that cost time to learn

- Fix a broken e2e suite **before** you use it as a gate. A gate that is red for old reasons teaches everyone to ignore it.
- `workers: 1` when specs share the database.
- The browser: the bundled Chromium works on Windows, macOS and Linux. Use `channel: "msedge"` or `"chrome"` only if you need the installed browser.
- Evidence of a manual check goes in `verify-evidence/`, never in `test-results/`: Playwright wipes that folder on every run.
