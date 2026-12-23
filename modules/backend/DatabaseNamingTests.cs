using Xunit;
using System.Text.RegularExpressions;
using {{Namespace}}.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;

namespace {{Namespace}}.Tests;

public sealed partial class DatabaseNamingTests
{
    [GeneratedRegex("^[a-z0-9_]+$")]
    private static partial Regex SnakeCase();

    [GeneratedRegex("\"[A-Z]")]
    private static partial Regex QuotedPascalCaseIdentifier();

    private static IRelationalModel BuildRelationalModel()
    {
        var options = new DbContextOptionsBuilder<{{DbContext}}>()
            .UseNpgsql("Host=localhost;Database=never_connected")
            .Options;
        using var db = new {{DbContext}}(options);
        return db.GetService<IDesignTimeModel>().Model.GetRelationalModel();
    }

    private static List<string> AllNames(IRelationalModel model)
    {
        var names = new List<string>();
        foreach (var table in model.Tables)
        {
            names.Add(table.Name);
            names.AddRange(table.Columns.Select(c => $"{table.Name}.{c.Name}"));
            if (table.PrimaryKey is { } pk)
            {
                names.Add(pk.Name);
            }

            names.AddRange(table.UniqueConstraints.Select(u => u.Name));
            names.AddRange(table.ForeignKeyConstraints.Select(f => f.Name));
            names.AddRange(table.Indexes.Select(i => i.Name));
        }

        names.AddRange(model.Model.GetSequences().Select(s => s.Name));
        return names;
    }

    [Fact]
    public void Every_table_column_key_foreign_key_and_index_name_is_snake_case()
    {
        var offenders = AllNames(BuildRelationalModel())
            .Where(n => n != "__EFMigrationsHistory")
            .Where(n => n.Split('.').Any(part => !SnakeCase().IsMatch(part)))
            .ToList();

        Assert.True(offenders.Count == 0, "Not snake_case: " + string.Join(", ", offenders));
    }

    [Fact]
    public void No_name_exceeds_the_PostgreSQL_identifier_limit()
    {
        var tooLong = AllNames(BuildRelationalModel())
            .SelectMany(n => n.Split('.'))
            .Where(part => part.Length > 63)
            .ToList();

        Assert.True(tooLong.Count == 0, "Longer than 63 characters: " + string.Join(", ", tooLong));
    }

    [Fact]
    public void The_model_has_tables_to_check()
    {
        Assert.NotEmpty(BuildRelationalModel().Tables);
    }

    [Fact]
    public void Raw_SQL_fragments_of_the_model_contain_no_quoted_PascalCase_identifier()
    {
        var model = BuildRelationalModel();
        var fragments = new List<(string Where, string? Sql)>();
        foreach (var table in model.Tables)
        {
            foreach (var column in table.Columns)
            {
                fragments.Add(($"{table.Name}.{column.Name} DefaultValueSql", column.DefaultValueSql));
                fragments.Add(($"{table.Name}.{column.Name} ComputedColumnSql", column.ComputedColumnSql));
            }

            fragments.AddRange(table.CheckConstraints.Select(c => ($"{table.Name} check {c.Name}", (string?)c.Sql)));
            fragments.AddRange(table.Indexes.Select(i => ($"{table.Name} index {i.Name} filter", i.Filter)));
        }

        var offenders = fragments
            .Where(f => f.Sql is not null && QuotedPascalCaseIdentifier().IsMatch(f.Sql))
            .Select(f => $"{f.Where}: {f.Sql}")
            .ToList();

        Assert.True(offenders.Count == 0, "Quoted PascalCase identifier: " + string.Join(" | ", offenders));
    }
}
