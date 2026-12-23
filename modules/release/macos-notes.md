# macOS notes (development machine)

## Install the tools

```
brew install --cask dotnet-sdk
brew install node@22 postgresql@17 libpq
brew link --force libpq
brew services start postgresql@17
dotnet tool install --global dotnet-ef
```

`libpq` gives `psql`, `pg_dump` and `pg_restore`. Apple Silicon uses the runtime id `osx-arm64`, Intel Macs use `osx-x64`.

## What changes from Windows

| Windows (PowerShell) | macOS and Linux (zsh, bash) |
| --- | --- |
| `$env:NAME = 'x'` | `export NAME=x` |
| `scripts\publish.ps1` | `scripts/publish.sh` (`chmod +x` once) |
| `C:\path\file` | `/path/file` |
| stop a process tree with `taskkill` | `kill <pid>` |
| `Get-Content file -Raw` | `cat file` |
| `netstat -ano` and `findstr :5173` | `lsof -i :5173` |

## Line endings

Keep `.gitattributes` with `* text=auto eol=lf`. Biome is set to `lineEnding: lf`, and a checkout with CRLF fails the check on Windows.

## Playwright

`npx playwright install chromium` downloads the browser. No `channel` setting is needed.

## Same checks everywhere

`npm run ci`, `npm run verify:doctor` and `dotnet test` behave the same on all systems. Only the shell commands in the table above change.
