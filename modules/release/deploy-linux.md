# Deploy to Linux (systemd + nginx)

Layout for Debian and Ubuntu. Other distributions differ only in the package commands.

## Once

1. Install the **.NET 10 ASP.NET Core runtime**, nginx and the PostgreSQL client. Create the database and run the install script (`idempotent-sql.md`).
2. Create a user and a folder: `sudo useradd --system --home /srv/{{app}} {{app}}`, then `sudo mkdir -p /srv/{{app}}/app && sudo chown -R {{app}} /srv/{{app}}`.
3. Copy the `app` folder to `/srv/{{app}}/app`.

## Configuration

`/etc/{{app}}.env`, mode 600, owned by root (`sudo chmod 600 /etc/{{app}}.env`):

```
ASPNETCORE_ENVIRONMENT=Production
ConnectionStrings__Default=Host=localhost;Database=<db>;Username=<owner>;Password=<password>
AllowedHosts=app.example.com
Seed__AdminEmail=you@example.com
Seed__AdminPassword=<temporary password>
```

## Service

`/etc/systemd/system/{{app}}.service`:

```
[Unit]
Description={{app}}
After=network.target postgresql.service

[Service]
WorkingDirectory=/srv/{{app}}/app
ExecStart=/usr/bin/dotnet /srv/{{app}}/app/{{ApiAssembly}}.dll --urls http://127.0.0.1:5000
EnvironmentFile=/etc/{{app}}.env
User={{app}}
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```
sudo systemctl daemon-reload
sudo systemctl enable --now {{app}}
journalctl -u {{app}} -f
```

## nginx

```
server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Add TLS with certbot (`sudo certbot --nginx -d app.example.com`). If the app builds absolute URLs or checks HTTPS, it must trust the forwarded headers (`app.UseForwardedHeaders(...)`).

## First administrator

Same as on IIS: start with the two `Seed__` variables, sign in, change the password, then **delete the `Seed__AdminPassword` line** from `/etc/{{app}}.env` and run `sudo systemctl restart {{app}}`.

## Upgrade and rollback

1. Backup: `pg_dump -Fc ... -f before.dump && test -s before.dump`.
2. `sudo systemctl stop {{app}}`, keep the old folder as `app.previous`, copy the new one, run the install script, `sudo systemctl start {{app}}`.
3. Check `curl -s http://127.0.0.1:5000/api/version` and the health endpoint.
4. Rollback: stop, restore `app.previous` and, if the database changed, the backup.
