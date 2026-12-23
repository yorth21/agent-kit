# Backend testing patterns

## Use a real PostgreSQL, not a fake

Integration tests run against a real PostgreSQL. In-memory providers hide the exact errors that production gives (constraints, deferred foreign keys, sequences, case sensitivity).

- The connection comes from an environment variable, for example `APP_TEST_PG='Host=localhost;Port=5432;Username=postgres;Password=<local password>'`. Without it the PostgreSQL tests are skipped, and the pure tests still run.
- Each test class creates a throwaway database with a unique name, runs the migrations on it, and drops it at the end. No test depends on another test's data.

```csharp
public sealed class DatabaseFixture : IAsyncLifetime
{
    public string ConnectionString { get; private set; } = "";
    private string _name = "";
    private string _admin = "";

    public async Task InitializeAsync()
    {
        _admin = Environment.GetEnvironmentVariable("APP_TEST_PG") ?? "";
        _name = "test_" + Guid.NewGuid().ToString("N");
        await using (var connection = new NpgsqlConnection(_admin))
        {
            await connection.OpenAsync();
            await new NpgsqlCommand($"create database {_name}", connection).ExecuteNonQueryAsync();
        }

        ConnectionString = new NpgsqlConnectionStringBuilder(_admin) { Database = _name }.ConnectionString;
        var options = new DbContextOptionsBuilder<{{DbContext}}>().UseNpgsql(ConnectionString).Options;
        await using var db = new {{DbContext}}(options);
        await db.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        NpgsqlConnection.ClearAllPools();
        await using var connection = new NpgsqlConnection(_admin);
        await connection.OpenAsync();
        await new NpgsqlCommand($"drop database if exists {_name} with (force)", connection).ExecuteNonQueryAsync();
    }
}
```

## What to test

- Test only what an endpoint adds: its sort whitelist, its filters, the scoping by user, its error keys. Paging and the response envelope are tested once in a shared test.
- One test per rule you were asked for, plus one test per existing behavior your change touches.
- Assert every visible effect: status code, body, and that a rejected request leaves the stored data unchanged.
- Go through the public interface (HTTP), not internal tables.

## Commands

```
dotnet test -c Release          # Release, not Debug, when the API is running from Debug
APP_TEST_PG='...' dotnet test   # include the PostgreSQL tests
```
