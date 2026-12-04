import { runMigrations, closeDb } from '../server/db/sqlite.js';

runMigrations();
closeDb();
console.log('SQLite migrations completed successfully.');
