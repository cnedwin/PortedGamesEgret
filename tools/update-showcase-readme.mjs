import { readFile, writeFile } from 'node:fs/promises';
import { readCatalog } from './showcase-admin/catalog.mjs';
import { CATALOG_PATH, README_PATH, updateShowcaseReadme } from './showcase-admin/showcase-readme.mjs';

const catalogPath = new URL('../' + CATALOG_PATH, import.meta.url);
const readmePath = new URL('../' + README_PATH, import.meta.url);
const [catalog, readme] = await Promise.all([readFile(catalogPath, 'utf8'), readFile(readmePath, 'utf8')]);
const next = updateShowcaseReadme(readme, readCatalog(catalog).games);
if (next !== readme) await writeFile(readmePath, next, 'utf8');
console.log(next === readme ? 'README already matches the showcase catalog.' : 'Updated the README game list.');
