import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { buildData } from './build-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'site', 'public', 'data');
const OFFLINE_DIST = path.join(ROOT, 'site', 'dist-offline');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  function walk(curr) {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  walk(dir);
  return out.sort();
}

async function main() {
  // 1. Ensure fresh built data without clobbering an already-synced meta.json unless --rebuild is requested
  const forceRebuild = process.argv.includes('--rebuild');
  if (forceRebuild || !fs.existsSync(path.join(DATA_DIR, 'meta.json'))) {
    buildData({ outDir: DATA_DIR });
  }

  // 2. Build IIFE bundle compatible with file:// protocol (no ES module CORS block)
  execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', 'site'], {
    cwd: ROOT,
    env: { ...process.env, SPK_OFFLINE_ZIP: '1' },
    stdio: 'inherit',
  });

  // 3. Bundle all JSON data files into offline-data.js
  const dataMap = {};
  for (const full of walkFiles(DATA_DIR)) {
    if (!full.endsWith('.json')) continue;
    const rel = path.relative(DATA_DIR, full).split(path.sep).join('/');
    dataMap[rel] = JSON.parse(fs.readFileSync(full, 'utf8'));
  }
  const offlineDataJs = `window.__PREPKIT_OFFLINE_DATA__ = ${JSON.stringify(dataMap)};\n`;
  fs.writeFileSync(path.join(OFFLINE_DIST, 'offline-data.js'), offlineDataJs, 'utf8');

  // Remove duplicated raw data/ folder from dist-offline (already embedded in offline-data.js)
  fs.rmSync(path.join(OFFLINE_DIST, 'data'), { recursive: true, force: true });

  // 4. Patch index.html so classic scripts run cleanly on file:// without CORS errors
  const indexPath = path.join(OFFLINE_DIST, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html
    .replace(/<script\s+type="module"\s+crossorigin\s+src="([^"]+)"><\/script>/g, '<script defer src="./offline-data.js"></script>\n    <script defer src="$1"></script>')
    .replace(/\s+crossorigin(?=\s|>)/g, '');
  fs.writeFileSync(indexPath, html, 'utf8');

  // 5. Create zip archive (skip repository placeholder dotfiles/dot-directories like .gitkeep)
  const zip = new JSZip();
  for (const full of walkFiles(OFFLINE_DIST)) {
    const rel = path.relative(OFFLINE_DIST, full).split(path.sep).join('/');
    if (rel.split('/').some((seg) => seg.startsWith('.'))) continue;
    zip.file(rel, fs.readFileSync(full));
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const datedZipName = `security-kit-offline-${todayStr}.zip`;
  const datedZipPath = path.join(ROOT, datedZipName);
  const distOfflineDir = path.join(ROOT, 'site', 'dist', 'offline');
  const distZipPath = path.join(distOfflineDir, 'security-kit-offline.zip');

  // Prune stale dated offline zip archives in ROOT so only the freshly built archive remains
  for (const entry of fs.readdirSync(ROOT)) {
    if (/^security-kit-offline-\d{4}-\d{2}-\d{2}\.zip$/.test(entry) && entry !== datedZipName) {
      fs.rmSync(path.join(ROOT, entry), { force: true });
    }
  }

  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });
  fs.writeFileSync(datedZipPath, buf);
  fs.mkdirSync(distOfflineDir, { recursive: true });
  fs.writeFileSync(distZipPath, buf);

  console.log(
    `Built portable offline zip: ${path.basename(datedZipPath)} (${(buf.length / 1024).toFixed(1)} KB) and site/dist/offline/security-kit-offline.zip`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
