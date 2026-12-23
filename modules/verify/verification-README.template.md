# Verifying a front end change in the running app

Prove a UI change works in the real app (real API, real database) with evidence a person can review in seconds. Screen names come from the [feature map](features/README.md). Commands run from the front end folder.

Flow: Launch, Doctor, Drive, Evidence, Cleanup.

## Order of a change

1. `npm run verify:doctor`, green.
2. `npm run verify -- --feature <id>` BEFORE the change (baseline screenshots).
3. Make the change.
4. Affected unit tests, `npx tsc -b`, `npx biome check .`.
5. `npm run verify -- --feature <id>` AFTER, and LOOK at the screenshots of what changed.
6. Drive the behavior you changed by hand (the smoke only proves the screen loads).
7. The single e2e spec of that feature on one project.

## Launch

The app is two processes. Check first, start only what is missing.

| Process | Command | Ready when |
| --- | --- | --- |
| API | `{{API_START}}` | `{{API_READY}}` |
| Front end | `npm run dev` | `Local: {{BASE_URL}}` |

Rules:
- Never kill a process you did not start. A running API or front end that the doctor accepts is shared: use it and leave it running.
- If a port is taken by something that is not this app, stop and report what answers. Do not move the app to another port.
- Never build, publish or change the database to make a check pass.

## Drive

```
npm run verify -- --list
npm run verify -- --feature home
npm run verify -- --feature all --role user
```

Options: `--role`, `--viewport 1280x720|1440x900|both`, `--viewport-only`, `--out <dir>`. Exit code 0 all passed, 1 a check failed, 2 the app is not running.

## Evidence

A proof contains: the real user path (how the screen was reached, as which role), the action and the resulting state, console and network health, both viewports without overflow, and the commands you ran with exit codes. It lives in `verify-evidence/<timestamp>/` (`report.md` first, then `screenshots/`). A failed run is saved with the suffix `-FAILED`.

## Cleanup

- Stop only what you started, by the handle you got.
- Name everything you create with the `e2e.` prefix so the helpers can remove it.

## What to run for what kind of change

| Change | Run |
| --- | --- |
| A new screen | Add it to `verify.config.mjs`, create its feature file and index row, doctor, verify as each role, its e2e spec |
| A form or dialog | Doctor, verify the feature, drive the invalid and the valid submit at both viewports |
| A shared component | `--feature all` for each role, open three screenshots, the specs of the screens that use it |
| A route or guard | `--feature all` for each role (the redirect rows are the proof), the login and session specs |
