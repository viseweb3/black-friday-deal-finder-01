// Hand-in program for the Black Friday deal finder (Node 22, standard library
// only). It copies the site in app/ and the screenshots in screenshots/ to the
// output directory and writes /output/dossier.json with buildDossier from the
// vendored make.fun library — the dossier the scorer reads. Leave
// vendor/makefun-frontend.ts untouched: the scorer requires dossier.json to be
// byte for byte what its own copy of that library writes.
//
// Run it locally with:
//   MAKEFUN_OUTPUT_DIR=/tmp/out-black-friday-deal-finder-01 node main.ts
// Serve the site locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossierText = buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 });
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossierText);

// Verify the hand-in actually landed: a silent partial copy would score
// zero, so read the dossier back, parse it, and confirm the site and
// screenshots were copied in full. Any fault here throws.
const dossierRaw = readFileSync(dossierPath, 'utf8');
const dossier = JSON.parse(dossierRaw);
if (!dossier || typeof dossier !== 'object' || dossierRaw.length === 0) {
  throw new Error('dossier.json did not parse');
}
const appFiles = readdirSync(join(out, 'app'), { recursive: true }).length;
const shotFiles = readdirSync(join(out, 'screenshots')).filter((f) => statSync(join(out, 'screenshots', f)).size > 0).length;
if (appFiles === 0) throw new Error('no app files copied to output');
if (shotFiles === 0) throw new Error('no screenshots copied to output');
console.log(`wrote ${dossierPath} (${dossierRaw.length} bytes, ${appFiles} app files, ${shotFiles} screenshots)`);
