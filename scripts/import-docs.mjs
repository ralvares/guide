import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walkAdoc(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkAdoc(full));
    else if (entry.name.endsWith('.adoc')) out.push(full);
  }
  return out.sort();
}

function parseAdocTopic(rootDir, filePath, product, version) {
  const rel = path.relative(rootDir, filePath).split(path.sep).join('/').replace(/\.adoc$/, '');
  const raw = fs.readFileSync(filePath, 'utf8');
  const titleMatch = raw.match(/^=\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : path.basename(rel);
  const headings = [...raw.matchAll(/^==+\s+(.+)$/gm)].map((m) => m[1].trim()).slice(0, 15);
  const summaryMatch = raw
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('=') && !p.startsWith(':') && !p.startsWith('[') && !p.startsWith('//'));
  const summary = (summaryMatch || title).replace(/\s+/g, ' ').slice(0, 320);
  const techPreview = /Technology Preview|TechPreview/i.test(raw);
  const url = `https://docs.redhat.com/en/documentation/${product}/${version}/html/${rel}`;
  return { id: rel, title, headings, summary, tech_preview: techPreview, url };
}

function main() {
  const sourcesPath = path.join(ROOT, 'imported', 'docs', '_sources.yaml');
  const sources = parseStrictYaml(sourcesPath).data || [];
  if (sources.length === 0) {
    console.log('No documentation repositories configured in imported/docs/_sources.yaml.');
    return;
  }

  for (const src of sources) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-docs-'));
    try {
      execFileSync('git', ['clone', '--depth', '1', '--branch', src.ref, src.repo, tmp], { stdio: 'inherit' });
      const topics = walkAdoc(tmp).map((f) => parseAdocTopic(tmp, f, src.product, src.version));
      const outPath = path.join(ROOT, 'imported', 'docs', src.product, `${src.version}.yaml`);
      writeImportedYaml(
        outPath,
        {
          source: `${src.repo} (${src.ref})`,
          sourceVersion: src.version,
          license: 'Apache-2.0',
        },
        topics,
      );
      console.log(`Harvested ${topics.length} doc topics into ${path.relative(ROOT, outPath)}.`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}

main();
