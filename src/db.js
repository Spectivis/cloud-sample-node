import mysql from 'mysql2/promise';
import pg from 'pg';

// MySQL 8 logs users in with caching_sha2_password. Over a connection
// without TLS, mysql2 needs permission to fetch the server's public key for
// that. The database is on the node's private address, so this is allowed.
// MariaDB does not use it, and the option changes nothing there.
const MYSQL_OPTIONS = { allowPublicKeyRetrieval: true };

// Open a database from DATABASE_URL. A postgres:// URL uses pg, a
// mysql:// or mariadb:// URL uses mysql2. When DATABASE_URL is empty the
// connection is built from the DB_* parts (MySQL/MariaDB). Both use a pool,
// which opens a new connection when the server closes an idle one.
export async function openDb() {
    const raw = process.env.DATABASE_URL;
    if (!raw) {
        const pool = mysql.createPool({
            ...MYSQL_OPTIONS,
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USERNAME || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_DATABASE || 'guestbook',
        });
        await pool.query('SELECT 1');
        return { db: wrapMysql(pool), driver: 'mysql' };
    }
    if (raw.startsWith('postgres://') || raw.startsWith('postgresql://')) {
        const pool = new pg.Pool({ connectionString: raw });
        await pool.query('SELECT 1');
        return { db: wrapPg(pool), driver: 'pg' };
    }
    const pool = mysql.createPool({ ...MYSQL_OPTIONS, uri: mysqlUri(raw) });
    await pool.query('SELECT 1');
    return { db: wrapMysql(pool), driver: 'mysql' };
}

// mysql2 reads mysql:// only, so a mariadb:// URL is given to it as mysql://.
function mysqlUri(raw) {
    return raw.replace(/^mariadb:\/\//, 'mysql://');
}

function wrapMysql(pool) {
    return {
        async query(text, params) {
            const [rows] = await pool.query(text, params);
            return rows;
        },
        async close() {
            await pool.end();
        },
    };
}

function wrapPg(pool) {
    return {
        async query(text, params) {
            const result = await pool.query(text, params);
            return result.rows;
        },
        async close() {
            await pool.end();
        },
    };
}

// DDL per driver. MySQL uses AUTO_INCREMENT, Postgres uses GENERATED identity.
export function createTableSql(driver) {
    if (driver === 'pg') {
        return `CREATE TABLE IF NOT EXISTS entries (
            id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            name VARCHAR(80) NOT NULL,
            message VARCHAR(500) NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
    }
    return `CREATE TABLE IF NOT EXISTS entries (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        message VARCHAR(500) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`;
}

// Positional placeholders: ? for MySQL, $n for Postgres.
export function insertSql(driver) {
    if (driver === 'pg') {
        return 'INSERT INTO entries (name, message) VALUES ($1, $2)';
    }
    return 'INSERT INTO entries (name, message) VALUES (?, ?)';
}
