# core

How an agent works in the project: the rules file, the feature file, the work loop.

- **Needs:** nothing. Works in any repository.
- **Installs:** `AGENTS.md`, `odd/tasks/` with a feature template, `docs/workflow.md`.
- **Done when:** `AGENTS.md` exists at the repository root and `odd/tasks/_template.md` exists.

## Steps

1. Copy `AGENTS.md.template` to `AGENTS.md` at the repository root. If the project already has `AGENTS.md` or `CLAUDE.md`, merge: keep the project's own lines, add the "Working agreements" section.
2. Replace every `{{...}}` in it (see `params.example.json`).
3. Copy `feature-task.template.md` to `odd/tasks/_template.md`.
4. Copy `workflow.md` to `docs/workflow.md`.
5. Commit: `chore(agent): add working agreements and feature template`.
