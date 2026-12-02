import express from 'express';
import { insertSql, openDb } from './db.js';

export async function createApp() {
    const { db, driver } = await openDb();
    const app = express();

    // HTTPS ends at the edge. Trust the private ranges the edge uses.
    app.set('trust proxy', ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']);
    app.use(express.urlencoded({ extended: false }));

    // The health check answers without touching the database.
    app.get('/up', (_req, res) => {
        res.status(200).send('OK');
    });

    app.get('/', async (_req, res, next) => {
        try {
            const rows = await db.query(
                'SELECT id, name, message, created_at FROM entries ORDER BY id DESC LIMIT 20',
            );
            res.type('html').send(render(rows));
        } catch (err) {
            next(err);
        }
    });

    app.post('/entries', async (req, res, next) => {
        try {
            const name = String(req.body.name || '').trim();
            const message = String(req.body.message || '').trim();
            if (!name || !message || name.length > 80 || message.length > 500) {
                res.status(422).send('Name and message are required.');
                return;
            }
            await db.query(insertSql(driver), [name, message]);
            res.redirect(303, '/');
        } catch (err) {
            next(err);
        }
    });

    return app;
}

function escape(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function render(entries) {
    const items = entries
        .map(
            (e) =>
                `<li><strong>${escape(e.name)}</strong> <small>${escape(new Date(e.created_at).toUTCString())}</small><br>${escape(e.message)}</li>`,
        )
        .join('\n');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Spectivis Cloud sample: Node</title>
<style>
body{font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;color:#1a1a19}
form{display:grid;gap:.5rem;margin:1rem 0}
input,textarea{font:inherit;padding:.4rem;border:1px solid #ccc;border-radius:.3rem}
button{font:inherit;padding:.4rem 1rem;cursor:pointer}
ul{list-style:none;padding:0}
li{border-top:1px solid #e7e6e2;padding:.6rem 0}
small{color:#6b6b66}
</style>
</head>
<body>
<h1>Guestbook</h1>
<p>A small Express guestbook on Spectivis Cloud. Entries are rows in the database.</p>
<form method="post" action="/entries">
<input name="name" required maxlength="80" placeholder="Your name">
<textarea name="message" required maxlength="500" placeholder="Your message"></textarea>
<button type="submit">Add entry</button>
</form>
${entries.length ? `<ul>${items}</ul>` : '<p>No entries yet.</p>'}
</body>
</html>`;
}
