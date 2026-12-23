# backend

PostgreSQL names in snake_case, enforced by a test, and the test pattern for backend work.

- **Needs:** .NET 10, EF Core, Npgsql (PostgreSQL), xUnit.
- **Installs:** `SnakeCaseNamingConvention.cs`, `DatabaseNamingTests.cs`, `testing-patterns.md`, `docs/api-conventions.md`.
- **Done when:** the naming test passes, and `dotnet ef migrations script` shows only snake_case names.

## Why

Hand written SQL with `"AspNetUsers"` and `"UserId"` needs quotes everywhere, and one forgotten quote fails at runtime. With snake_case nothing needs quotes. The convention is about 200 lines in the project, no extra package, and the test fails the build if a name drifts.

## Steps (new database)

1. Copy `SnakeCaseNamingConvention.cs` to the API project's `Data/` folder and replace `{{Namespace}}`.
2. In the DbContext: `protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder) { configurationBuilder.Conventions.Add(_ => new SnakeCaseNamingConvention()); }`.
3. Copy `DatabaseNamingTests.cs` to the test project, replace `{{Namespace}}` and `{{DbContext}}`. It builds the model only, no database needed.
4. Create the first migration. Run the tests.
5. Copy `testing-patterns.md` and `api-conventions.template.md` (to `docs/api-conventions.md`), and fill them in.
6. Commit: `feat(db): snake_case names with a guard test`.

## Steps (existing database in PascalCase)

This changes every table and column of a database that may hold data. It is high risk (data you cannot rebuild): ask for an independent review.

1. Do steps 1 to 3 above. Do not create the migration yet.
2. Take a backup and check it: `pg_dump -Fc -h <host> -U <user> -d <db> -f before.dump && test -s before.dump`. **Join with `&&`, not `;`.** In a real project a failed dump did not stop the migration that followed it.
3. Add **one new migration** that renames everything. Never edit the old ones. EF generates `RenameTable`, `RenameColumn` and `RenameIndex` for you. It does not rename primary key, foreign key and unique constraint names, nor identity sequences: add them by hand with `migrationBuilder.Sql("ALTER TABLE ... RENAME CONSTRAINT ...")` and `ALTER SEQUENCE ... RENAME TO ...`. Write the `Down` too.
4. Apply it to a copy of the database first. Check on the copy:
   - Row counts and a checksum per table are the same as before.
   - Identity sequences continue from the right value (insert a row).
   - No name with an uppercase letter is left (`select table_name from information_schema.tables where table_schema='public' and table_name <> lower(table_name)`; same for columns and constraints).
   - `Down` then `Up` again leaves the same schema.
   - A fresh database built from all migrations has the same schema as the migrated copy.
5. Apply it to the real database. Keep the backup.
6. Update every raw SQL string, script and test that used the old names (search for quoted identifiers: `grep -rn '"[A-Z]' --include=*.cs --include=*.sql --include=*.ts`).
7. Generate the install script with `dotnet ef migrations script --idempotent` and check it has no BOM (see `modules/release/idempotent-sql.md`).

## Mistakes to avoid

- An existing deployment on the old code stops working once the database is renamed. Deploy the new code and the new database together.
- A generated migration designer file is huge. A native code review may refuse a change that includes it. Commit the migration on its own and rely on the tests above for that commit.
