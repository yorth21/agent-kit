# Real examples

Each one: what went wrong, how it was found, the fix, and the check that stops it now. They come from the project this kit was extracted from.

## 1. Effects that should not be effects

**Problem.** Pages adopted server data inside `useEffect`: load a package, then copy it into state, or add a menu from a deep link. Effects run on mount and on reload, so each one had to guard against running again.

**Found by.** An audit of every effect: 26 in total.

**Fix.** Each one became one of four things:

| The effect was | It became |
| --- | --- |
| Copying data into state | a value computed while rendering |
| Reacting to a click | the event handler or the mutation callback |
| Resetting state when an id changed | `key={id}` on the component |
| Loading server data | the route loader |

The ones that stayed (six files) are real synchronization with something outside React: a toolbar flush on unmount, the theme listener, a keyboard shortcut, focus on mount, a timer cleanup.

**Check.** A Biome plugin fails any `useEffect`, `useLayoutEffect`, `useInsertionEffect`, and an import ban covers `react`. The six legitimate ones are listed by file with a reason. New files get no exemption.

Illustrative pattern (not copied from the project):

```tsx
useEffect(() => {
  setSelected(items[0])
}, [items])
```

```tsx
const selected = pick ?? items[0]
```

Plugin: `modules/front/biome-plugins/no-use-effect.grit`.

## 2. The comment rule needed a different kind of plugin

**Problem.** Comments that explain what code does go stale and mislead the agent that reads them next.

**Found by.** Trying the obvious tool. Biome's GritQL plugins match syntax trees, and comments are not nodes in them, so a `.grit` rule can never see a comment.

**Fix.** A JavaScript plugin that walks the tokens and reads their leading and trailing trivia.

**Check.** Any comment under `src/` and `e2e/` fails the build, `biome-ignore` included. Generated code and the shadcn folder are excluded.

Plugin: `modules/front/biome-plugins/no-comments.js`.

## 3. A table 1442 px wide on a 1280 px screen

**Problem.** The functionalities table overflowed its container.

**Found by.** A person opening the screenshot. The smoke test had passed: the heading was visible, there were no console errors, no failed requests.

**Cause.** The shared table cell had `whitespace-nowrap`, and a few cells held long paths (up to 516 px).

**Fix.** Let the cells wrap. One shared class changed, with the sorting and the URL state untouched.

**Check.** `verify` now measures horizontal overflow of the page and finds any element whose content is wider than its box (clipping). It also repeats the lesson in its documentation: a pass means the screen is healthy, not that it looks right. Someone must open the screenshots of what changed.

Code: `modules/verify/verify.mjs`, function `findClipped`.

## 4. A test suite that was red before anyone changed anything

**Problem.** 16 end-to-end tests failed on the base commit. The team had learned to ignore the suite.

**Found by.** Running the whole suite on a clean checkout before starting any work, then reading each failure.

**Cause.** All 16 were stale. The screens had changed on purpose (a route renamed, headings, navigation, a column removed) and the specs still described the old ones. None was an application bug.

**Fix.** Update the specs, and not the app. One rule written down first: a failing spec is repaired only if the spec is stale. A failure that is an app defect is reported, not hidden.

**Check.** The whole suite became the gate before closing a screen, at both viewports.

## 5. Evidence that disappeared

**Problem.** Screenshots of a manual check vanished.

**Cause.** They were saved in `test-results/`, and Playwright wipes that folder at the start of every run.

**Fix.** Evidence goes in `verify-evidence/<timestamp>/`, ignored by git and by Biome. A failed run is saved as `<timestamp>-FAILED` so it never looks like a proof.

## 6. Renaming every table of a database that has data

**Problem.** Tables and columns were PascalCase, so every hand written SQL needed quotes (`"AspNetUsers"`, `"UserId"`).

**Fix.** One naming convention in code, no extra package, plus one new migration that renames everything. EF renames tables, columns and indexes by itself. It does **not** rename primary key, foreign key and unique constraint names, nor identity sequences, so those were written by hand.

**What was verified before applying it to the real data:** row counts and checksums per table, sequences continuing, no uppercase name left, `Down` then `Up` again giving the same schema, and a fresh install matching the migrated one.

**A slip worth copying the lesson from.** A fresh backup command failed because of the order of its arguments. The next command, joined with `;`, ran the migration anyway. Nothing was lost because an earlier backup existed and the migration was reversible. Join with `&&` and check the dump file is not empty.

**Check.** `DatabaseNamingTests` builds the model and fails if any name is not snake_case. Without the convention it prints the offenders:

```
Not snake_case: Menus, Menus.Id, Menus.MenuCode, PK_Menus, FK_Menus_Menus_ParentId, IX_Menus_MenuCode
```

Code: `modules/backend/`.

## 7. Bugs found while building this kit

The kit was tested by running it, and running it found four mistakes in the first version:

- The naming test used `[Fact]` without importing xUnit. In the source project a global using hid it. Fixed: the template imports it.
- `publish.sh` had `${API_PROJECT:-{{ApiProject}}}`. Bash closes the expansion at the first `}`, so the path ended with `}}`. Fixed: the default lives in its own variable.
- The script assumed it lived in the project's `scripts/` folder and failed when run from elsewhere. Fixed: `REPO_ROOT` overrides it.
- The connection string variable name differs per project. Fixed: `CONNECTION_ENV`.
