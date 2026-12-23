# release

Version from git tags, one command to build a release, an install script for the database, and deploy notes for Windows (IIS), Linux (systemd + nginx) and macOS (development).

- **Needs:** git, .NET 10 SDK, Node 20 or newer.
- **Installs:** `scripts/publish.sh` and `publish.ps1`, `scripts/dev.sh` and `dev.ps1`, `docs/versioning.md`, `docs/deploy-iis.md` or `docs/deploy-linux.md`, `CHANGELOG.md`.
- **Done when:** after `git tag -a v0.1.0 -m "0.1.0"`, `scripts/publish.sh` (or `.ps1`) writes `artifacts/publish/app` and the migrations bundle, and the app reports `0.1.0` as its version.

## Steps

1. Add MinVer to the API project and set the tag prefix (see `versioning.md`).
1. Make sure the repository has a local tool manifest with `dotnet-ef`, because the publish scripts run `dotnet tool restore` to build the migrations bundle: `dotnet new tool-manifest` then `dotnet tool install dotnet-ef` (this creates `.config/dotnet-tools.json`; commit it).
2. Copy the scripts for the systems your team uses. Replace `{{ApiProject}}` (for example `backend/MyApp.Api`) and `{{Runtime}}` (`win-x64`, `linux-x64`, `osx-arm64`). On macOS and Linux run `chmod +x scripts/*.sh`.
3. Copy `CHANGELOG.template.md` to `CHANGELOG.md`.
4. Copy the deploy guide that matches your server. Keep only that one.
5. Expose the version in the API (see `versioning.md`).
6. Test the flow once: tag, publish, check the version, delete the test tag.
7. Commit: `chore(release): versioning and publish scripts`.

## The flow

```mermaid
flowchart LR
  A[feature branch] -->|merge --no-ff| B[develop]
  B -->|fast-forward| C[main]
  C -->|annotated tag vX.Y.Z| D[publish from the tag]
  D --> E[app folder + migrations bundle]
  D --> F[idempotent SQL from the tag]
```

Publish only from a tagged commit. Publishing from `develop` gives a version with a commit-count suffix, and that is what the app shows to users.
