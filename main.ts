// main.ts — hands in The Keeper's Night: copies game/ and screenshots/ into the
// output directory in sorted order and writes dossier.json with the kit's
// buildDossier. Node 22 standard library only, no network, deterministic bytes:
// no timestamps, no random values, no unsorted directory listings.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Every file under dir, as sorted relative paths with forward slashes.
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string): void => {
    const entries = readdirSync(current, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(relative(dir, full).split(sep).join('/'));
    }
  };
  walk(dir);
  return found.sort();
}

function copyTree(sourceDir: string, targetDir: string): number {
  const files = listFiles(sourceDir);
  for (const rel of files) {
    const target = join(targetDir, ...rel.split('/'));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(sourceDir, ...rel.split('/')), target);
  }
  return files.length;
}

// Clear the output directory's children only; the directory itself may be a
// read-only mount point in the grader, so it is never removed.
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(outputDir).sort()) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}

const gameFiles = copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
const shotFiles = copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

if (!existsSync(join(outputDir, 'game', 'index.html'))) {
  throw new Error('hand-in is missing game/index.html');
}
const dossierBytes = statSync(join(outputDir, 'dossier.json')).size;
console.log(`handed in ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${dossierBytes} bytes`);
