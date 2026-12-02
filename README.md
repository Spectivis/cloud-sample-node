# Spectivis Cloud sample: Node

A small Express guestbook that shows the parts of an app Spectivis Cloud runs for you.

| Part | How the page shows it |
|---|---|
| Database | Entries are rows in the database, created by `npm run migrate`. The app reads `DATABASE_URL` and picks `mysql2` or `pg` from its scheme. |
| Proxy trust | `trust proxy` is set to the private ranges the edge uses, so `req.ip` and `req.protocol` see through the edge proxy. |
| Health check | `GET /up` returns 200 without touching the database. |

There is no Redis and no build step. The page is plain HTML with one small CSS block.

## Deploy it on Spectivis Cloud

1. In Spectivis Cloud, choose New app, then "Deploy a sample", then Node.
2. Leave the Node preset on. It sets the release command to `npm run migrate`.
3. Open the app. Add an entry and it appears at the top of the list.

## Run it locally

You need Node 24 and a MySQL or Postgres database.

```
npm install
export PORT=8080
export DATABASE_URL='mysql://root:root@localhost:3306/guestbook'
# or: export DATABASE_URL='postgres://postgres:postgres@localhost:5432/guestbook'
npm run migrate
npm start
```

When `DATABASE_URL` is empty the MySQL connection is built from `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD`.

## Build check

`railpack plan .` with Railpack 0.43.0 detects the Node provider with npm. The start command is `npm run start` and the release command is `npm run migrate`.
