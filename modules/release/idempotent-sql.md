# Install script for the database

One SQL file that creates a new database or brings an old one up to date. It reads `__EFMigrationsHistory` and runs only the migrations that are missing, so it is safe to run twice.

## Generate it from the tag

```
git switch --detach v1.2.0
dotnet ef migrations script --idempotent --project {{ApiProject}} --output artifacts/{{app}}-migrations-v1.2.0.sql
```

Name it `<app>-migrations-<tag>.sql` so nobody wonders which version it belongs to.

## Check it

1. **No BOM.** Some Windows tools add a byte-order mark and `psql` then fails on the first line.
   - macOS and Linux: `head -c 3 file.sql | xxd` must not show `efbbbf`. Remove it with `sed -i '1s/^\xEF\xBB\xBF//' file.sql` (macOS: `sed -i '' '1s/^\xEF\xBB\xBF//' file.sql`).
   - Windows PowerShell: `[IO.File]::WriteAllText($path, (Get-Content $path -Raw), (New-Object Text.UTF8Encoding $false))`.
2. **Same as a regeneration.** Generate it again from the same tag and compare: `diff <(tr -d '\r' < a.sql) <(tr -d '\r' < b.sql)` prints nothing.
3. **Try it on an empty database first.** `createdb scratch && psql -d scratch -v ON_ERROR_STOP=1 -f file.sql`, then drop it.

## Run it on the server

```
psql -h <host> -U <owner> -d <database> -v ON_ERROR_STOP=1 -f <app>-migrations-<tag>.sql
```

- Use the **owner** of the database, so the tables belong to the right user.
- A new installation: create an empty database and run the file. An existing one: run the same file, it applies only what is missing.
- Take a verified backup first: `pg_dump -Fc -h <host> -U <user> -d <db> -f before.dump && test -s before.dump`.
