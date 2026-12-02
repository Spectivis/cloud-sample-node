import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

// A stand-in database that keeps entries in memory.
function memoryDb() {
    const rows = [];
    return {
        rows,
        async query(sql, params) {
            if (sql.startsWith('INSERT')) {
                rows.unshift({ id: rows.length + 1, name: params[0], message: params[1], created_at: new Date() });
                return [];
            }
            return rows;
        },
    };
}

let server;
let base;
let db;

before(async () => {
    db = memoryDb();
    const app = await createApp({ db, driver: 'mysql' });
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

const post = (body) =>
    fetch(`${base}/entries`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(body),
        redirect: 'manual',
    });

test('the health check answers', async () => {
    const response = await fetch(`${base}/up`);
    assert.equal(response.status, 200);
});

test('the page renders with no entries', async () => {
    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /Your starter Node app/);
    assert.match(html, /No entries yet\./);
});

test('posting adds an entry and the page lists it, escaped', async () => {
    const response = await post({ name: 'Ada', message: '<b>Hello</b>' });
    assert.equal(response.status, 303);
    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /&lt;b&gt;Hello&lt;\/b&gt;/);
});

test('an entry without a message is refused', async () => {
    const before = db.rows.length;
    const response = await post({ name: 'Ada', message: ' ' });
    assert.equal(response.status, 422);
    assert.match(await response.text(), /The message is required/);
    assert.equal(db.rows.length, before);
});

test('the stylesheet is served', async () => {
    const response = await fetch(`${base}/starter.css`);
    assert.equal(response.status, 200);
});
