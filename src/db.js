import mysql from 'mysql2/promise';
import pg from 'pg';

// Open a database from DATABASE_URL. A postgres:// URL uses pg, a
// mysql:// or mariadb:// URL uses mysql2. When DATABASE_URL is empty the
// connection is built from the DB_* parts (MySQL/MariaDB).
export async function openDb() {
    const raw = process.env.DATABASE_URL;
    if (!raw) {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USERNAME || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_DATABASE || 'guestbook',
        });
        return { db: wrapMysql(connection), driver: 'mysql' };
    }
    if (raw.startsWith('postgres://') || raw.startsWith('postgresql://')) {
        const pool = new pg.Pool({ connectionString: raw });
        await pool.query('SELECT 1');
        return { db: wrapPg(pool), driver: 'pg' };
    }
    const connection = await mysql.createConnection(raw);
    return { db: wrapMysql(connection), driver: 'mysql' };
}

function wrapMysql(connection) {
    return {
        async query(text, params) {
            const [rows] = await connection.query(text, params);
            return rows;
        },
        async close() {
            await connection.end();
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
