import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { parseStrictYaml, walkYamlFiles } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

const TYPE_MATCHERS = {
  segment: (r) => /^people\/segments\/[^/]+\.yaml$/.test(r),
  audience: (r) => /^people\/audiences\/[^/]+\.yaml$/.test(r),
  product: (r) => /^portfolio\/[^/]+\/_product\.yaml$/.test(r),
  feature: (r) => /^portfolio\/[^/]+\/features\/[^/]+\.yaml$/.test(r),
  hub: (r) => /^compliance\/hubs\/[^/]+\.yaml$/.test(r),
  framework: (r) => /^compliance\/frameworks\/[^/]+\/_framework\.yaml$/.test(r),
  regulation: (r) => /^compliance\/regulations\/[^/]+\/[^/]+\.yaml$/.test(r),
  capability: (r) => /^capabilities\/[^/]+\/[^/]+\.yaml$/.test(r),
  gap: (r) => /^gaps\/[^/]+\.yaml$/.test(r),
  demo: (r) => /^proof\/[^/]+\/[^/]+\.yaml$/.test(r),
  track: (r) => /^use-cases\/[^/]+\/_track\.yaml$/.test(r),
  question: (r) => /^use-cases\/[^/]+\/questions\/[^/]+\.yaml$/.test(r),
  topic: (r) => /^library\/topics\/[^/]+\.yaml$/.test(r),
  term: (r) => /^library\/glossary\/[^/]+\/[^/]+\.yaml$/.test(r),
  resource: (r) => /^library\/resources\/[^/]+\/[^/]+\.yaml$/.test(r),
  cve: (r) => /^pulse\/cves\/\d{4}\/[^/]+\.yaml$/.test(r),
  news: (r) => /^pulse\/news\/\d{4}\/\d{2}\/[^/]+\.yaml$/.test(r),
};

function main() {
  const [type, oldField, newField] = process.argv.slice(2);
  if (!type || !oldField || !newField || !TYPE_MATCHERS[type]) {
    console.error(`Usage: npm run rename-field -- <type> <old-field> <new-field>`);
    console.error(`Types: ${Object.keys(TYPE_MATCHERS).join(', ')}`);
    process.exit(1);
  }

  let updated = 0;
  for (const full of walkYamlFiles(CONTENT_DIR)) {
    const rel = path.relative(CONTENT_DIR, full).split(path.sep).join('/');
    if (!TYPE_MATCHERS[type](rel)) continue;
    const raw = fs.readFileSync(full, 'utf8');
    const firstLine = raw.split('\n')[0].startsWith('# yaml-language-server:') ? raw.split('\n')[0] : '';
    const parsed = parseStrictYaml(full, raw);
    if (!parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) continue;
    if (!Object.prototype.hasOwnProperty.call(parsed.data, oldField)) continue;

    const outObj = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      outObj[k === oldField ? newField : k] = v;
    }
    fs.writeFileSync(full, `${firstLine ? firstLine + '\n' : ''}${YAML.stringify(outObj, { lineWidth: 120 })}`, 'utf8');
    updated++;
  }
  console.log(`Renamed field "${oldField}" -> "${newField}" in ${updated} ${type} file(s).`);
}

main();
