# Install the kit in a project (instructions for an AI agent)

You are an AI coding agent. A person gave you this file and the path of their project. Your job: measure the project, ask a few questions, then install the modules that apply, one at a time, and prove each one works.

Work in the **target project**, not in this repository. Read this repository, change only the target.

## Rules

1. **Measure before changing.** Run `node <kit>/tools/diagnose.mjs <project>` and read the JSON. It tells you the tools in use, how much old code breaks the rules, and which modules apply.
2. **One module = one branch = one commit.** Branch name `chore/kit-<module>`. Commit message `chore(<module>): ...` as written in the module's `MODULE.md`.
3. **Fix, do not exempt.** When a new lint rule fails on old code, fix the old code in the same change. Never add an exception only to turn the check green. The only allowed exceptions are the legitimate cases listed in the module.
4. **Prove it.** A module is done only when its "Done when" line is true and you ran the command that shows it. Then run `node <kit>/tools/check.mjs <project> <module>` for the structure.
5. **Stop on the human's decisions.** Ask before: changing a database name, deleting data, upgrading a major version of a tool, removing a library the project uses (axios, zustand, and so on), or publishing anything.
6. **No secrets.** Never write passwords, tokens or `.env` contents into any file or message. Test passwords come from environment variables.
7. **Report honestly.** At the end say what passed, what failed, what you skipped and why. Never describe an unrun check as passed.

## Steps

### 1. Measure

```
node <kit>/tools/diagnose.mjs <project>
```

Keep the output. Note: front end folder, Biome version (needs 2.6 or newer), whether Vitest and Playwright exist, the debt counts (`filesWithEffects`, `filesWithComments`, `filesWithFetch`, `filesWithAxios`, `filesWithZustand`), `databaseNamesInPascalCase`, and the operating system.

### 2. Ask the person (all at once, then proceed)

- Which modules do they want? Default: every module the diagnosis marks as applicable. The order is fixed: `core`, `front`, `e2e`, `verify`, `backend`, `release`.
- If `filesWithAxios` or `filesWithZustand` is above zero: migrate those usages to the single `fetch` layer and TanStack Query now, or allow them as this project's convention (then delete those two rows from `biome.json` and from the conventions table)?
- If `databaseNamesInPascalCase` is true: rename now (one migration, high risk) or keep the old names and install only the test pattern?
- How is the app deployed (IIS, Linux, other)? Only that deploy guide is installed.
- Names for the placeholders in `params.example.json`.

### 3. Install, module by module

For each chosen module, in order:

1. `git switch -c chore/kit-<module>` from the project's integration branch.
2. Open `<kit>/modules/<module>/MODULE.md` and follow its Steps.
3. Run the commands in its "Done when" and show the output.
4. `node <kit>/tools/check.mjs <project> <module>`.
5. Commit. Do not merge or push: the person decides.

If a step cannot be done as written (a different folder layout, another test runner), adapt the step, keep the intent, and write the change in the report.

### 4. Report

A short table: module, branch, commit, "Done when" result, anything skipped. Then the next step for the person (merge, and which module comes next).

## Operating systems

The kit runs the same checks on Windows, macOS and Linux. When a step has a shell command, use the one for the operating system in the diagnosis (see `docs/cross-platform.md`).
