// Starlight Strikers — hand-in program (Node 22+, standard library only).
//
// What it does, in plain terms: it takes this repository's game/ folder and
// screenshots/ folder, copies them into the output directory the grader
// provides (/output, or MAKEFUN_OUTPUT_DIR when I run it by hand), and then
// asks the vendored make.fun library to write /output/dossier.json — the
// summary of the game the judge reads. If the library refuses anything
// (a screenshot too big, a missing index.html, too many files), I print
// every problem I can find myself and exit with code 1 instead of
// pretending the hand-in worked.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, so a local run fails the same way the grader would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: dossier refused — ${findProblems(outDir, caps).join('\n  ') || error.message}`);
  console.error(`(buildDossier stopped at: ${error.message})`);
  process.exitCode = 1;
}

// Walk the output the same way the gate does and collect every problem,
// instead of stopping at the first one the library reports.
function findProblems(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  const shotsDir = join(outDir, 'screenshots');

  let entries = 0;
  let totalBytes = 0;
  let indexBytes = -1;
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
        problems.push(`game/${path}: path is over ${caps.game_path_max_bytes} bytes`);
      }
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, path);
      } else if (entry.isFile()) {
        const size = lstatSync(full).size;
        totalBytes += size;
        if (path === 'index.html') indexBytes = size;
      } else {
        problems.push(`game/${path}: not a plain file (no symlinks or special files)`);
      }
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    problems.push('game/ is missing or cannot be read');
  }
  if (entries > caps.game_max_files) problems.push(`game/ holds ${entries} entries (max ${caps.game_max_files})`);
  if (totalBytes > caps.game_max_bytes) problems.push(`game/ is ${totalBytes} bytes (max ${caps.game_max_bytes})`);
  if (indexBytes === -1) problems.push('game/index.html is missing');
  else if (indexBytes > 1048576) problems.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);

  const maxShots = caps.screenshots?.max ?? 4;
  const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    problems.push('screenshots/ is missing or cannot be read');
  }
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > maxShots) problems.push(`screenshots/ holds ${shots.length} files (max ${maxShots})`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: bad name (letters, digits, . _ - only)`);
    }
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > maxShotBytes) problems.push(`screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
    const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}
