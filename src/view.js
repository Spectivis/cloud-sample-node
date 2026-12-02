import { createRequire } from 'node:module';

const expressVersion = createRequire(import.meta.url)('express/package.json').version;
const nodeVersion = process.versions.node.split('.').slice(0, 1).join('.');

function escape(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatWhen(value) {
    const date = new Date(value);
    const pad = (n) => String(n).padStart(2, '0');
    return `${months[date.getUTCMonth()]} ${date.getUTCDate()}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

function entriesList(entries) {
    if (!entries.length) {
        return '<p class="empty">No entries yet.</p>';
    }
    const items = entries
        .map(
            (e) => `<li>
                                <div class="who"><strong>${escape(e.name)}</strong><span class="when">${formatWhen(e.created_at)}</span></div>
                                <p>${escape(e.message)}</p>
                            </li>`,
        )
        .join('\n                            ');
    return `<ul class="entries">
                            ${items}
                        </ul>`;
}

export function renderPage({ host, entries, errors = [], form = {} }) {
    const count = entries.length;
    const runtime = `Node ${nodeVersion}`;
    return `<!DOCTYPE html>
<html lang="en" data-framework="node">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Spectivis Cloud sample: Node</title>
    <link rel="stylesheet" href="/starter.css">
</head>
<body>
<div class="page">
    <header class="top">
        <span class="host">${escape(host)}</span>
        <nav>
            <a href="#guestbook">Guestbook</a>
            <a class="outline" href="https://spectivis.com">Spectivis Cloud</a>
        </nav>
    </header>

    <main>
        <section class="welcome">
            <div class="welcome-copy">
                <h1>Your starter Node app</h1>
                <p class="intro">Hosted on Spectivis Cloud. This guestbook uses the parts of the platform a Node app has by default. Edit <code>src/<wbr>view.js</code>, push, and the new version goes live.</p>

                <ul class="services">
                    <li>
                        <span class="name">Database</span>
                        <span class="detail"><span class="state ok">Connected</span> &middot; ${count} ${count === 1 ? 'entry' : 'entries'} shown</span>
                    </li>
                    <li>
                        <span class="name">Migrations</span>
                        <span class="detail"><code>npm run migrate</code> creates the table before each version starts.</span>
                    </li>
                    <li>
                        <span class="name">Health check</span>
                        <span class="detail"><code>/up</code> answers without touching the database.</span>
                    </li>
                </ul>

                <div class="actions">
                    <a class="button" href="#guestbook">Sign the guestbook</a>
                    <a class="button quiet" href="https://spectivis.com">Open Spectivis Cloud</a>
                </div>
            </div>

            <div class="panel" aria-hidden="true">
                <dl class="panel-meta">
                    <div><dt>Framework</dt><dd>Express ${escape(expressVersion)}</dd></div>
                    <div><dt>Runtime</dt><dd>${runtime}</dd></div>
                </dl>
                <div class="panel-word">Node.js</div>
            </div>
        </section>

        <section class="guestbook" id="guestbook">
            <div>
                <h2>Sign the guestbook</h2>
                <p class="sub">Entries are stored in the database.</p>
                <form class="form" method="post" action="/entries">
                    <label class="field">Name <input name="name" value="${escape(form.name)}" required maxlength="80" autocomplete="name"></label>
                    <label class="field">Message <textarea name="message" required maxlength="500">${escape(form.message)}</textarea></label>
                    ${errors.map((message) => `<p class="error">${escape(message)}</p>`).join('\n                    ')}
                    <button class="button" type="submit">Add entry</button>
                </form>
            </div>

            <div>
                <h2>Entries</h2>
                <p class="sub">Newest first.</p>
                ${entriesList(entries)}
            </div>
        </section>
    </main>

    <footer class="foot">
        <span>Express ${escape(expressVersion)} on ${runtime}</span>
        <a href="https://spectivis.com">spectivis.com</a>
    </footer>
</div>
</body>
</html>`;
}
