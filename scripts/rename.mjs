import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { parseStrictYaml, walkYamlFiles } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

function replaceInValue(val, oldId, newId) {
  let changed = false;
  if (typeof val === 'string') {
    if (val === oldId) return { val: newId, changed: true };
    return { val, changed: false };
  }
  if (Array.isArray(val)) {
    const out = val.map((item) => {
      const r = replaceInValue(item, oldId, newId);
      if (r.changed) changed = true;
      return r.val;
    });
    return { val: out, changed };
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const newKey = k === oldId ? newId : k;
      if (newKey !== k) changed = true;
      const r = replaceInValue(v, oldId, newId);
      if (r.changed) changed = true;
      out[newKey] = r.val;
    }
    return { val: out, changed };
  }
  return { val, changed: false };
}

function main() {
  const [oldId, newId] = process.argv.slice(2);
  if (!oldId || !newId) {
    console.error('Usage: npm run rename -- <old-id> <new-id>');
    process.exit(1);
  }

  const files = walkYamlFiles(CONTENT_DIR);
  let movedFile = null;
  let newFilePath = null;

  // Locate matching file for oldId
  for (const full of files) {
    const rel = path.relative(CONTENT_DIR, full).split(path.sep).join('/');
    const base = path.basename(rel, '.yaml');
    let id = base;
    if (/^portfolio\/([^/]+)\/_product\.yaml$/.test(rel)) id = rel.split('/')[1];
    else if (/^portfolio\/([^/]+)\/features\/([^/]+)\.yaml$/.test(rel)) id = `${rel.split('/')[1]}/${base}`;
    else if (/^compliance\/frameworks\/([^/]+)\/_framework\.yaml$/.test(rel)) id = rel.split('/')[2];
    else if (/^compliance\/regulations\/([^/]+)\/([^/]+)\.yaml$/.test(rel)) id = `${rel.split('/')[2]}/${base}`;
    else if (/^use-cases\/([^/]+)\/_track\.yaml$/.test(rel)) id = rel.split('/')[1];
    else if (/^use-cases\/([^/]+)\/questions\/([^/]+)\.yaml$/.test(rel)) id = `${rel.split('/')[1]}/${base}`;

    if (id === oldId) {
      movedFile = full;
      if (oldId.includes('/') && newId.includes('/')) {
        const [, newSlug] = newId.split('/');
        newFilePath = path.join(path.dirname(full), `${newSlug}.yaml`);
      } else if (base === '_track' || base === '_product' || base === '_framework') {
        const oldDir = path.dirname(full);
        const newDir = path.join(path.dirname(oldDir), newId);
        fs.renameSync(oldDir, newDir);
        newFilePath = path.join(newDir, `${base}.yaml`);
      } else {
        newFilePath = path.join(path.dirname(full), `${newId}.yaml`);
      }
      if (movedFile !== newFilePath && fs.existsSync(movedFile)) {
        fs.renameSync(movedFile, newFilePath);
      }
      console.log(`Moved ${path.relative(ROOT, movedFile)} -> ${path.relative(ROOT, newFilePath)}`);
      break;
    }
  }

  if (!movedFile) {
    console.error(`No content file found for ID "${oldId}".`);
    process.exit(1);
  }

  // Rewrite all references across content/
  let updatedCount = 0;
  const oldSlug = oldId.includes('/') ? oldId.split('/')[1] : oldId;
  const newSlug = newId.includes('/') ? newId.split('/')[1] : newId;

  for (const full of walkYamlFiles(CONTENT_DIR)) {
    const raw = fs.readFileSync(full, 'utf8');
    const firstLine = raw.split('\n')[0].startsWith('# yaml-language-server:') ? raw.split('\n')[0] : '';
    const parsed = parseStrictYaml(full, raw);
    if (!parsed.data) continue;

    let { val, changed } = replaceInValue(parsed.data, oldId, newId);
    // Also update track question_order if a question was renamed
    if (path.basename(full) === '_track.yaml' && oldId.includes('/') && Array.isArray(val.question_order)) {
      const nextOrder = val.question_order.map((s) => (s === oldSlug ? newSlug : s));
      if (JSON.stringify(nextOrder) !== JSON.stringify(val.question_order)) {
        val.question_order = nextOrder;
        changed = true;
      }
    }
    if (changed) {
      const out = `${firstLine ? firstLine + '\n' : ''}${YAML.stringify(val, { lineWidth: 120 })}`;
      fs.writeFileSync(full, out, 'utf8');
      updatedCount++;
    }
  }

  console.log(`Updated references in ${updatedCount} file(s). Run npm run validate to verify.`);
}

main();
