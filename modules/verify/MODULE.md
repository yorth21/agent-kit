# verify

Prove a screen works in the **running app** with evidence a person reviews in seconds. A passing unit test does not tell you the page looks right.

- **Needs:** the e2e module (Playwright), Node 20 or newer. `psql` only if you set `db` in the config.
- **Installs:** `scripts/verify.mjs`, `scripts/verify-doctor.mjs`, `verify.config.mjs`, `docs/verification/`, a local skill for the agent.
- **Done when:** `npm run verify:doctor` is green and `npm run verify -- --feature all` writes a `report.md` that starts with `PASS`.

## What it checks on every screen and every viewport

```mermaid
flowchart LR
  A[Sign in as a role] --> B[Open the route]
  B --> C[Landmark visible]
  C --> D[Right access or redirect]
  D --> E[No console errors]
  E --> F[No failed requests]
  F --> G[No horizontal overflow]
  G --> H[No clipped content]
  H --> I[Screenshot and report.md]
```

A pass means the screen loads healthy. It does not mean it looks right: someone must open the screenshots of what changed.

## Steps

1. Copy `verify.mjs` and `verify-doctor.mjs` to `<front end>/scripts/`.
2. Copy `verify.config.example.mjs` to `<front end>/verify.config.mjs` and fill it in: URLs, the page title, login labels, test accounts, and one entry per screen under `features`. Passwords come from environment variables, never from the file.
3. Add to `package.json`: `"verify:doctor": "node scripts/verify-doctor.mjs"`, `"verify": "node scripts/verify.mjs"`. Add `verify-evidence/` to `.gitignore` and to the Biome ignore list.
4. Create `docs/verification/README.md` from `verification-README.template.md`, `docs/verification/features/README.md` from `features-README.template.md`, and one file per screen from `feature.template.md`.
5. Create the agent skill from `SKILL.md.template` at `.agents/skills/verify-<app>/SKILL.md` (or the folder your agent reads skills from).
6. Run `npm run verify:doctor`. Fix what it reports, one line each, then run `npm run verify -- --feature all`. Open two screenshots to confirm they show the right screen.
7. Commit: `chore(verify): runtime verification`.

## Works on Windows, macOS and Linux

Everything is Node and Playwright, so the commands are the same on the three systems. Only the way you start the app differs (see `modules/release/dev.sh` and `dev.ps1`) and where `psql` comes from (see `docs/cross-platform.md` in the kit repository, not in the target project).
