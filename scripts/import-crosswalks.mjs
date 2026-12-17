import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

async function main() {
  const sourcesPath = path.join(ROOT, 'imported', 'crosswalks', '_sources.yaml');
  const sources = parseStrictYaml(sourcesPath).data || [];
  if (sources.length === 0) {
    console.log('No crosswalk sources configured in imported/crosswalks/_sources.yaml.');
    return;
  }

  for (const src of sources) {
    const outFile = `${src.source_framework}-to-${src.target_framework}.yaml`;
    const outPath = path.join(ROOT, 'imported', 'crosswalks', outFile);

    if (src.snapshot_only) {
      console.log(`Skipping snapshot-only crosswalk "${src.name}" (keeping imported/crosswalks/${outFile}).`);
      continue;
    }

    let rawText;
    if (src.path) {
      rawText = fs.readFileSync(path.resolve(ROOT, src.path), 'utf8');
    } else if (src.url) {
      // Guard non-raw GitHub directory/HTML pages (e.g. /tree/ or /blob/) so we never YAML-parse HTML
      if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:tree|blob)\//.test(src.url)) {
        console.log(`Skipping non-raw HTML URL for "${src.name}" (${src.url}); keeping existing imported/crosswalks/${outFile}.`);
        continue;
      }
      const res = await fetch(src.url);
      if (!res.ok) throw new Error(`Failed to fetch ${src.url}: HTTP ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      rawText = await res.text();
      if (contentType.includes('text/html') || /^\s*</.test(rawText)) {
        console.log(`Skipping HTML response for "${src.name}" (${src.url}); keeping existing imported/crosswalks/${outFile}.`);
        continue;
      }
    } else {
      continue;
    }

    const parsed = src.path?.endsWith('.json') || src.url?.endsWith('.json')
      ? JSON.parse(rawText)
      : parseStrictYaml(sourcesPath, rawText).data;
    const rows = Array.isArray(parsed)
      ? parsed.map((r) => ({
          source: String(r.source),
          target: String(r.target),
          relation: ['equal', 'subset', 'superset', 'intersects'].includes(r.relation) ? r.relation : 'intersects',
        }))
      : [];

    if (rows.length === 0 && fs.existsSync(outPath)) {
      console.log(`No array rows parsed for "${src.name}"; keeping existing imported/crosswalks/${outFile}.`);
      continue;
    }

    writeImportedYaml(
      outPath,
      {
        source: src.url || src.path,
        sourceVersion: new Date().toISOString().slice(0, 10),
        license: src.license,
      },
      rows,
    );
    console.log(`Imported ${rows.length} crosswalk mapping(s) into imported/crosswalks/${outFile}.`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
