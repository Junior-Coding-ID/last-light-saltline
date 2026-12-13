// LAST LIGHT: THE SALTLINE — entry builder for the make.fun fishing bounty.
//
// The game is the static site in game/ (one canvas, classic scripts, no
// network, runs from file://). This program hands it in: it copies game/
// and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR when set, otherwise /output) and writes dossier.json
// with the vendored make.fun library, under the same caps the scorer uses.
//
//   mkdir -p out-test && MAKEFUN_OUTPUT_DIR=out-test node main.ts
//
// Play it by opening game/index.html in a desktop browser. One evening,
// 17:00 to 19:00 in 180 seconds: cast deep into the labelled strata, hook
// what bites, work the tension line through every surge, and land the
// silver tarpon before the light dies. Close the day at $360 or better.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer passes to buildDossier, so a local run refuses
// exactly where the graded run would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  const shots = join(here, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(out, 'screenshots'), { recursive: true });
  }
}

function main(): void {
  copyEntry();
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`LAST LIGHT entry written to ${out} (dossier.json ${dossier.length} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused${err.limit ? ` (${err.limit})` : ''}: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
