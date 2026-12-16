import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildData } from './build-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function safeBuild() {
  try {
    buildData();
  } catch (err) {
    console.error(`[dev] build:data failed: ${err.message}`);
  }
}

// Initial data build before starting Vite
safeBuild();

// Watch content/ and imported/ for YAML edits (debounced)
let timer = null;
const scheduleRebuild = (_event, filename) => {
  if (filename && !filename.endsWith('.yaml') && !filename.endsWith('.yml')) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`[dev] YAML changed (${filename || 'content'}), rebuilding data...`);
    safeBuild();
  }, 150);
};

const watchers = [];
for (const dir of ['content', 'imported']) {
  const full = path.join(ROOT, dir);
  if (fs.existsSync(full)) {
    watchers.push(fs.watch(full, { recursive: true }, scheduleRebuild));
  }
}

const vite = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'site'], {
  cwd: ROOT,
  stdio: 'inherit',
});

const cleanup = () => {
  for (const w of watchers) w.close();
  vite.kill('SIGTERM');
};
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
vite.on('exit', (code) => {
  for (const w of watchers) w.close();
  process.exit(code ?? 0);
});
