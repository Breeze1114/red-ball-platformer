import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const EXCLUDED_ART_FILES = new Set(['backdrop-meadow.png', 'hero-ball.png']);

function shouldSkipArtEntry(entry, isArtRoot) {
  if (entry.name === '_raw') return true;
  if (isArtRoot && !entry.isDirectory()) {
    if (EXCLUDED_ART_FILES.has(entry.name)) return true;
    if (/^terrain-.*\.png$/i.test(entry.name)) return true;
  }
  return false;
}

async function copyDir(src, dst, { isArtDir = false } = {}) {
  await fs.mkdir(dst, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (shouldSkipArtEntry(entry, isArtDir)) continue;
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, dstPath, { isArtDir: false });
    } else {
      await fs.copyFile(srcPath, dstPath);
    }
  }
}

async function build() {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'vendor'), { recursive: true });

  // 1. 拷贝 Phaser 4 ESM 产物到公开 vendor/ 目录（Vercel 不暴露 node_modules）
  const phaserSrc = path.join(ROOT_DIR, 'node_modules', 'phaser', 'dist', 'phaser.esm.min.js');
  const phaserDst = path.join(DIST_DIR, 'vendor', 'phaser.esm.min.js');
  await fs.copyFile(phaserSrc, phaserDst);

  // 2. 改写 index.html 的 importmap 指向公开 ./vendor/phaser.esm.min.js
  const rawHtml = await fs.readFile(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const prodHtml = rawHtml.replace(
    '/node_modules/phaser/dist/phaser.esm.min.js',
    './vendor/phaser.esm.min.js'
  );
  if (!prodHtml.includes('./vendor/phaser.esm.min.js')) {
    throw new Error('Failed to rewrite Phaser importmap path in index.html');
  }
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), prodHtml, 'utf8');

  // 3. 拷贝源码与美术、字体资源（排除 _raw 与未引用的旧 PNG 资产）
  await copyDir(path.join(ROOT_DIR, 'src'), path.join(DIST_DIR, 'src'));
  await copyDir(path.join(ROOT_DIR, 'assets', 'art'), path.join(DIST_DIR, 'assets', 'art'), {
    isArtDir: true,
  });
  const fontsDir = path.join(ROOT_DIR, 'assets', 'fonts');
  try {
    await fs.access(fontsDir);
    await copyDir(fontsDir, path.join(DIST_DIR, 'assets', 'fonts'));
  } catch {
    // 若尚无字体目录则跳过
  }

  console.log('Built static production bundle into dist/ successfully.');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
