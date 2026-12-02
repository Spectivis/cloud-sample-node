import { createTableSql, openDb } from './db.js';

const { db, driver } = await openDb();
await db.query(createTableSql(driver));
await db.close();
console.log(`migrated (${driver})`);
