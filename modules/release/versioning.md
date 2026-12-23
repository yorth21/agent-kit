# Versioning

The version comes from git tags. Nobody edits a version number in a file.

## Setup (MinVer)

In the API `.csproj`:

```xml
<PropertyGroup>
  <MinVerTagPrefix>v</MinVerTagPrefix>
  <MinVerDefaultPreReleaseIdentifiers>alpha.0</MinVerDefaultPreReleaseIdentifiers>
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="MinVer" Version="8.0.0" PrivateAssets="all" />
</ItemGroup>
```

A commit with the tag `v1.2.0` builds as `1.2.0`. Commits after it build as `1.2.1-alpha.0.<n>`. A repository without tags builds as `0.0.0-alpha.0.<n>`.

## Flow

1. Work on a feature branch. Merge to `develop` with `git merge --no-ff`.
2. When `develop` is ready, update `CHANGELOG.md` and commit `chore(release): 1.2.0`.
3. Fast-forward `main` to `develop`: `git switch main && git merge --ff-only develop`.
4. Tag it: `git tag -a v1.2.0 -m "1.2.0"`. Pre-releases: `v1.2.0-beta.1`.
5. Push the branches and the tag: `git push origin develop main && git push origin v1.2.0`.
6. Publish **from the tag** (`git switch --detach v1.2.0`, then the publish script).

## Check the version at runtime

```csharp
app.MapGet("/api/version", () => new
{
    version = typeof(Program).Assembly
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
        ?.Split('+')[0]
});
```

After a deploy, `GET /api/version` must answer the tag you published. If it shows a suffix such as `-alpha.0.7`, you published a commit that is not the tag.
