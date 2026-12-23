using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;
using Npgsql.NameTranslation;

namespace {{Namespace}}.Data;

/// <summary>
/// Gives every table, column, key, foreign key and index a snake_case database name, so hand written SQL never needs
/// quoted identifiers (AspNetUsers -> asp_net_users, PK_Menus -> pk_menus). It runs when the model is finalized, after
/// every other convention and the fluent API, and rewrites index filters that quote a column.
/// Register it once in ConfigureConventions. The migrations history table is not in the model and keeps its name.
/// </summary>
public sealed class SnakeCaseNamingConvention : IModelFinalizingConvention
{
    private static readonly NpgsqlSnakeCaseNameTranslator Translator = new();

    /// <summary>The snake_case form of a CLR-style name; names that are already snake_case come back unchanged.</summary>
    public static string ToSnakeCase(string name) => Translator.TranslateMemberName(name);

    public void ProcessModelFinalizing(IConventionModelBuilder modelBuilder, IConventionContext<IConventionModelBuilder> context)
    {
        var entityTypes = modelBuilder.Metadata.GetEntityTypes().ToList();

        foreach (var entityType in entityTypes)
        {
            RewriteIndexFilters(entityType);
        }

        foreach (var entityType in entityTypes)
        {
            RenameTable(entityType);
        }

        foreach (var entityType in entityTypes)
        {
            foreach (var property in entityType.GetDeclaredProperties())
            {
                RenameColumn(property);
            }
        }

        foreach (var entityType in entityTypes)
        {
            foreach (var key in entityType.GetDeclaredKeys())
            {
                RenameKey(key);
            }

            foreach (var foreignKey in entityType.GetDeclaredForeignKeys())
            {
                RenameForeignKey(foreignKey);
            }

            foreach (var index in entityType.GetDeclaredIndexes())
            {
                RenameIndex(index);
            }
        }
    }

    private static void RenameTable(IConventionEntityType entityType)
    {
        var tableName = entityType.GetTableName();
        if (tableName is null)
        {
            return;
        }

        var snake = ToSnakeCase(tableName);
        if (snake == tableName)
        {
            return;
        }

        entityType.SetTableName(snake);
        if (entityType.GetTableName() != snake && entityType is IMutableEntityType mutable)
        {

            mutable.SetTableName(snake);
        }
    }

    private static void RenameColumn(IConventionProperty property)
    {
        var columnName = property.GetColumnName();
        if (columnName is null)
        {
            return;
        }

        var snake = ToSnakeCase(columnName);
        if (snake == columnName)
        {
            return;
        }

        property.SetColumnName(snake);
        if (property.GetColumnName() != snake && property is IMutableProperty mutable)
        {
            mutable.SetColumnName(snake);
        }
    }

    private static void RenameKey(IConventionKey key)
    {
        var name = key.GetName();
        if (name is null)
        {
            return;
        }

        var snake = ToSnakeCase(name);
        if (snake == name)
        {
            return;
        }

        key.SetName(snake);
        if (key.GetName() != snake && key is IMutableKey mutable)
        {
            mutable.SetName(snake);
        }
    }

    private static void RenameForeignKey(IConventionForeignKey foreignKey)
    {
        var name = foreignKey.GetConstraintName();
        if (name is null)
        {
            return;
        }

        var snake = ToSnakeCase(name);
        if (snake == name)
        {
            return;
        }

        foreignKey.SetConstraintName(snake);
        if (foreignKey.GetConstraintName() != snake && foreignKey is IMutableForeignKey mutable)
        {
            mutable.SetConstraintName(snake);
        }
    }

    private static void RenameIndex(IConventionIndex index)
    {
        var name = index.GetDatabaseName();
        if (name is null)
        {
            return;
        }

        var snake = ToSnakeCase(name);
        if (snake == name)
        {
            return;
        }

        index.SetDatabaseName(snake);
        if (index.GetDatabaseName() != snake && index is IMutableIndex mutable)
        {
            mutable.SetDatabaseName(snake);
        }
    }

    private static void RewriteIndexFilters(IConventionEntityType entityType)
    {
        foreach (var index in entityType.GetDeclaredIndexes())
        {
            var filter = index.GetFilter();
            if (filter is null)
            {
                continue;
            }

            var rewritten = filter;
            foreach (var property in entityType.GetProperties())
            {
                var columnName = property.GetColumnName();
                if (columnName is null)
                {
                    continue;
                }

                rewritten = rewritten.Replace($"\"{columnName}\"", $"\"{ToSnakeCase(columnName)}\"", StringComparison.Ordinal);
            }

            if (rewritten != filter)
            {
                index.SetFilter(rewritten);
                if (index.GetFilter() != rewritten && index is IMutableIndex mutable)
                {
                    mutable.SetFilter(rewritten);
                }
            }
        }
    }
}
