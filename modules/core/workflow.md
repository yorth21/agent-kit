# Workflow

The loop for every request. Small work skips steps 3 and 4.

```mermaid
flowchart LR
  A[Request] --> B[Explore the code]
  B --> C{Small?}
  C -- yes --> F[Change inline]
  C -- no --> D[Write the feature file]
  D --> E[Task by task]
  E --> F
  F --> G[Checks: lint, types, tests]
  G --> H[Prove it in the running app]
  H --> I[Commit and report]
```

1. **Explore.** Read the code you will change and the helpers it uses before proposing anything.
2. **Size it.** Small means you know the outcome, where it changes, nothing risky is involved, and someone could finish it from the request and the diff. Anything else is large.
3. **Feature file (large only).** `odd/tasks/<feature>.md` with numbered specs that quote the user, one line per task, and a log that starts with the original request. A requirement change adds a log line, rewrites only the affected spec and reopens only its task.
4. **Task by task.** Write a failing test when the behavior is testable, make it pass, check the task off only after you observed the result.
5. **Checks.** Lint, types, affected tests while iterating, the whole suite once at the end.
6. **Prove it.** For a screen, run it in the real app and look at the screenshots.
7. **Commit and report.** One commit per reviewable unit. Report what passed, what failed or was skipped, and what is next.

## High risk work gets a second pair of eyes

Ask for an independent review when a mistake would be hard to detect, hard to undo, or reaches beyond the change:

1. Data you cannot rebuild (migrations, deleting or rewriting stored data).
2. Security (login, permissions, secrets).
3. Contracts others use (public API, CLI flags, config formats).
4. Concurrency.
5. Delivery (installers, CI, deploy, dependencies).
6. Nothing would catch a regression.

End every code change with one line: `Risk: item N (reason)` or `Risk: none`.
