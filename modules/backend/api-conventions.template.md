# API conventions

Short, and copied by every endpoint. Keep it as the single source: an endpoint that deviates changes this file first.

## Errors

Every error answers `application/problem+json`:

```json
{ "status": 400, "title": "validation", "errors": { "email": ["Required."] } }
```

- `400 validation`: `errors` maps a field name to messages.
- `401`: not signed in. `403`: signed in without permission. `404`: the resource does not exist for this user.
- `409 conflict`: the data changed since the client read it.
- Messages are written for the person using the screen, in the language of the UI.

## Lists

- Query: `page` (from 1), `pageSize` (default 20, maximum 100), `sort` (a name from the endpoint's whitelist, `-name` for descending), `q` (text search).
- Answer: `{ "items": [], "page": 1, "pageSize": 20, "total": 0 }`.
- An unknown `sort` is `400 validation` under `errors.sort`.

## Ids

- Ids are never reused and never edited by the client.

## Access

- Each endpoint states who can call it (anyone, signed in, a role). The default is signed in.
- A screen that depends on a role has a test for each role.

## Versions

- The API exposes its version at `GET /api/version`.
