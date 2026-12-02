# Spectivis Cloud sample: Node

A small Express 5 guestbook that shows the parts of an app Spectivis Cloud runs for you.

| Part | How the page shows it |
|---|---|
| Database | Entries are rows in the database, created by `npm run migrate`. The app reads `DATABASE_URL` and picks `mysql2` or `pg` from its scheme. |
| Migrations | `npm run migrate` is the release command. It runs before each new version starts and creates the table if it is missing. |
| Static files | Express serves `public/starter.css` and the fonts. |
| Proxy trust | `trust proxy` is set to the private ranges the edge uses, so `req.ip` and `req.protocol` see through the edge proxy. |
| Health check | `GET /up` returns 200 without touching the database. |

This sample has no queue, scheduler, file uploads or broadcasting. Cloud's Node preset has the worker switched off with no command, no scheduler process, no persistent folder and no Reverb. Rather than add infrastructure the platform does not give a Node app by default, the page shows the database only.

There is no Redis and no build step.

## Deploy it on Spectivis Cloud

1. In Spectivis Cloud, choose New app, then "Deploy a sample", then Node.js.
2. Leave the Node preset on and turn on a database. Set the release command to `npm run migrate`, since the preset leaves it empty.
3. Open the app. Add an entry and it appears at the top of the list.

Cloud sets `PORT`, `HOST`, `NODE_ENV` and `DATABASE_URL`. The app listens on `0.0.0.0:$PORT`.

## Run it locally

You need Node 24 and a MySQL, MariaDB or PostgreSQL database.

```
npm install
export PORT=8080
export DATABASE_URL='mysql://root:root@localhost:3306/guestbook'
# or: export DATABASE_URL='postgres://postgres:postgres@localhost:5432/guestbook'
npm run migrate
npm start
```

When `DATABASE_URL` is empty the MySQL connection is built from `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD`.

## Test it

```
npm test
```

The tests use Node's built-in test runner and an in-memory stand-in for the database, so they need no database server.

## Build check

`railpack plan .` with Railpack 0.43.0 detects the Node provider with npm, on Node 24 from `.nvmrc`. It runs `npm install` and has no build step, so dependencies are not pruned. The start command is `npm run start`.
