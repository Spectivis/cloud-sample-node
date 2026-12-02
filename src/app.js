import { fileURLToPath } from 'node:url';
import express from 'express';
import { insertSql, openDb } from './db.js';
import { renderPage } from './view.js';

const latestEntriesSql = 'SELECT id, name, message, created_at FROM entries ORDER BY id DESC LIMIT 20';

// The database is passed in by the tests. The server opens the real one.
export async function createApp({ db, driver } = {}) {
    if (!db) {
        ({ db, driver } = await openDb());
    }
    const app = express();

    app.disable('x-powered-by');
    // HTTPS ends at the edge. Trust the private ranges the edge uses.
    app.set('trust proxy', ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']);
    app.use(express.urlencoded({ extended: false }));
    app.use(express.static(fileURLToPath(new URL('../public', import.meta.url)), { maxAge: '1h' }));

    // The health check answers without touching the database.
    app.get('/up', (_req, res) => {
        res.status(200).send('OK');
    });

    app.get('/', async (req, res, next) => {
        try {
            const entries = await db.query(latestEntriesSql);
            res.type('html').send(renderPage({ host: req.get('host'), entries }));
        } catch (err) {
            next(err);
        }
    });

    app.post('/entries', async (req, res, next) => {
        try {
            const name = String(req.body.name || '').trim();
            const message = String(req.body.message || '').trim();
            const errors = [];
            if (!name || name.length > 80) {
                errors.push('The name is required and can be up to 80 characters.');
            }
            if (!message || message.length > 500) {
                errors.push('The message is required and can be up to 500 characters.');
            }
            if (errors.length) {
                const entries = await db.query(latestEntriesSql);
                res.status(422)
                    .type('html')
                    .send(renderPage({ host: req.get('host'), entries, errors, form: { name, message } }));
                return;
            }
            await db.query(insertSql(driver), [name, message]);
            res.redirect(303, '/#guestbook');
        } catch (err) {
            next(err);
        }
    });

    return app;
}
