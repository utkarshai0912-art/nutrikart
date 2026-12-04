import fs from 'node:fs';
import path from 'node:path';
import { runMigrations, closeDb } from '../server/db/sqlite.js';
import { runCatalogImport, type CatalogImportPayload } from '../server/services/importer.js';

runMigrations();
const catalogPath = path.resolve(process.cwd(), 'data/import/nutrikart_public_catalog.json');
const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CatalogImportPayload;
const report = runCatalogImport(raw);
closeDb();

console.log('Catalog import complete:', JSON.stringify(report, null, 2));
