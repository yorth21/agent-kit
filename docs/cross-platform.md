# Windows, macOS and Linux

The checks do not depend on the system. Only a few shell commands do.

## Same everywhere

| Command | Notes |
| --- | --- |
| `npm run ci` | Biome, TypeScript, Vitest, build |
| `npm run e2e` | Playwright with the bundled Chromium |
| `npm run verify:doctor`, `npm run verify` | Node scripts |
| `dotnet test -c Release` | |
| `node tools/diagnose.mjs <project>` | |

## Different

| Task | Windows | macOS | Linux |
| --- | --- | --- | --- |
| Build a release | `scripts/publish.ps1` | `scripts/publish.sh` | `scripts/publish.sh` |
| Start API and front end | `scripts/dev.ps1` | `scripts/dev.sh` | `scripts/dev.sh` |
| Runtime id | `win-x64` | `osx-arm64` (Apple Silicon), `osx-x64` | `linux-x64` |
| Install `psql` | PostgreSQL installer | `brew install libpq` | `apt install postgresql-client` |
| Set an environment variable | `$env:NAME = 'x'` | `export NAME=x` | `export NAME=x` |
| Deploy the app | IIS (`deploy-iis.md`) | development only | systemd and nginx (`deploy-linux.md`) |

## Install the tools on macOS

See `modules/release/macos-notes.md`.

## Things that bite

- **Line endings.** Keep `* text=auto eol=lf` in `.gitattributes`. A CRLF checkout fails Biome.
- **Bundles.** The migrations bundle (`efbundle`) is built for one runtime id. Build it for the system that will run it: on the server, or in CI. Cross-building may work, but check it before relying on it.
- **Ports.** Never kill a process you did not start. Find who holds a port with `netstat -ano` (Windows) or `lsof -i :<port>` (macOS and Linux).
- **Case-sensitive paths.** macOS and Windows ignore case by default and Linux does not. An import written as `./Button` for a file named `button.tsx` passes locally and fails on the server.
