import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, validateAllLevels } from '../src/rules/levelData.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function collectScripts(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.vercel') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectScripts(full)));
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      files.push(full);
    }
  }
  return files;
}

const scripts = await collectScripts(ROOT_DIR);
for (const file of scripts) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const allCheck = validateAllLevels(LEVELS);
if (!allCheck.ok) {
  console.error('Levels validation failed:', allCheck.errors);
  process.exit(1);
}

console.log(
  `Checked ${scripts.length} JS/MJS files and validated all ${allCheck.count} levels (${allCheck.uniqueThemes} unique themes) successfully.`
);
