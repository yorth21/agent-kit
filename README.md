# agent-kit

Rules, checks and routines that make an AI coding agent reliable on a **React + .NET + PostgreSQL** project. You give an agent this repository and the path of your project. It installs everything, one module at a time, and proves each one works.

It comes from a real project. Every rule exists because something went wrong once.

## The idea

A rule written in a document works only if the agent reads it. A rule enforced by a tool works always.

```mermaid
flowchart LR
  A[The agent makes a mistake] --> B[You correct it]
  B --> C{Second time?}
  C -- no --> D[Move on]
  C -- yes --> E[Turn it into a check]
  E --> F[Lint rule, type or test]
  F --> G[The build fails if it happens again]
```

So the kit is mostly checks: lint rules that fail the build, tests that guard the database names, and a script that opens the real app and looks for broken layouts.

## What you get

| Module | What it does | Needs |
| --- | --- | --- |
| `core` | A short rules file for the agent, a feature file template, the work loop | Nothing |
| `front` | Lint rules that fail on `useEffect` misuse, code comments, stray `fetch`, `axios`, `zustand`, native `<select>`. Vitest setup. `npm run ci` | React, Vite, Biome 2.6+ |
| `e2e` | Playwright at two screen sizes, with helpers that catch clipped, misaligned and overflowing layouts | `front` |
| `verify` | Opens the running app as each role, checks health and layout, saves screenshots and a `report.md` | `e2e` |
| `backend` | snake_case database names with a test that guards them, test patterns against a real PostgreSQL | .NET 10, EF Core, Npgsql |
| `release` | Versions from git tags, one command to build a release, an SQL install script, deploy guides | git, .NET 10, Node |

## Install it

Open your agent in any folder and say:

> Read `AGENT-INSTALL.md` in `<path or URL of this repo>` and install the kit in `<path of your project>`.

The agent measures your project, asks a few questions, then installs each module on its own branch with its own commit. Nothing is merged or pushed for you.

```mermaid
flowchart TD
  A[diagnose: what the project has and how much old code breaks the rules] --> B[Agent asks you 4 or 5 questions]
  B --> C[Module on its own branch]
  C --> D[Run the Done when command]
  D --> E{Green?}
  E -- no --> C
  E -- yes --> F[Commit, report, next module]
```

You can also install one module by hand: open `modules/<name>/MODULE.md`. Each one lists what it needs, what it installs, how to know it is done, and the steps.

## Real examples

Errors that happened in the source project, and the check that now stops them. More in [docs/examples.md](docs/examples.md).

**An effect that ran too often.** The editor loaded a package and adopted a deep-link menu inside `useEffect`. Both moved to the route loader, and a test now pins the reload case (a reload of an entry whose package already has the menu adds nothing). The `front` module now fails the build on any new `useEffect`, so the next one is a decision, not a habit.

**A table 1442 px wide on a 1280 px screen.** A shared table cell had `whitespace-nowrap`. The smoke test passed, because the page loaded without errors. A person looking at the screenshot saw the problem. The fix was one class, and `verify` now checks horizontal overflow and clipped content on every screen.

**A test suite nobody trusted.** 16 end-to-end tests were red because the screens had changed on purpose (routes, titles, navigation) and the tests had not. The suite was repaired first, then made the gate. Zero of the 16 were app bugs.

## Windows, macOS and Linux

All checks are Node, Playwright and `dotnet`, so they run the same on the three systems. Where a command differs (publishing, starting the app, `psql`), the module gives both versions. See [docs/cross-platform.md](docs/cross-platform.md).

## What is in this repository

```
AGENT-INSTALL.md      the instructions the agent follows
params.example.json   the names the agent replaces in the templates
modules/<name>/       MODULE.md and the files to copy
tools/diagnose.mjs    measures a project, changes nothing
tools/check.mjs       checks a module is in place
docs/                 examples and cross-platform notes
```

## Limits

- It is built for one stack: React, Vite, TanStack, Biome, shadcn on the front; .NET 10, EF Core, PostgreSQL on the back. Other stacks can use `core` and the ideas, not the files.
- The `front` rules change old code, not only new code. On a project with many `useEffect` calls, expect a real migration.
- It is not a code reviewer. It makes some mistakes impossible and makes the others visible.

MIT license.
