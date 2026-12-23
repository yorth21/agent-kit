# Deploy to IIS (Windows Server)

## Once

1. Install the **.NET 10 Hosting Bundle** (the runtime and the IIS module), then run `iisreset`.
2. IIS site: physical path to the `app` folder, binding on your host name. The application pool uses **No Managed Code**.
3. Give the pool identity read access to the folder (`IIS AppPool\<pool name>`).
4. PostgreSQL: create the database and its owner, and run the install script (`idempotent-sql.md`).

## Configuration (environment variables)

| Variable | Value |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ConnectionStrings__Default` | the PostgreSQL connection string |
| `AllowedHosts` | the host name of the site |
| `Seed__AdminEmail` | first administrator e-mail (used only when no administrator exists) |
| `Seed__AdminPassword` | temporary password (at least 10 characters, change forced at first sign-in) |

Set them from an elevated PowerShell, one per variable (replace `<site>`):

```powershell
$appcmd = "$env:windir\system32\inetsrv\appcmd.exe"
& $appcmd set config "<site>" -section:system.webServer/aspNetCore /+"environmentVariables.[name='ConnectionStrings__Default',value='Host=localhost;Database=<db>;Username=<owner>;Password=<password>']" /commit:apphost
& $appcmd set config "<site>" -section:system.webServer/aspNetCore /+"environmentVariables.[name='Seed__AdminEmail',value='<you@example.com>']" /commit:apphost
& $appcmd set config "<site>" -section:system.webServer/aspNetCore /+"environmentVariables.[name='Seed__AdminPassword',value='<temporary password>']" /commit:apphost
```

Changing the variables recycles the pool. The app reads them when it starts.

## First administrator

1. Set the two `Seed__` variables and let the app start. It creates the user once, only when no administrator exists.
2. Sign in and change the password when asked.
3. **Remove the password variable**:
   `& $appcmd set config "<site>" -section:system.webServer/aspNetCore /-"environmentVariables.[name='Seed__AdminPassword']" /commit:apphost`

## Upgrade

1. Stop the site (or put `app_offline.htm` in the folder).
2. Copy the new `app` folder over the old one. Production settings live in IIS, not in the folder.
3. Run the install script for the new tag.
4. Start the site. Check `GET /api/version` and the health endpoint.

## Rollback

Restore the previous app folder and, if the new version changed the database, the backup you took before the upgrade.
