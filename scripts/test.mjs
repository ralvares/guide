import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import MiniSearch from 'minisearch';
import { buildData } from './build-data.mjs';
import { parseStrictYaml, walkYamlFiles } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUILT_SCHEMAS_DIR = path.join(ROOT, 'schemas', 'built');

const GOLDEN_FIXED_NOW = new Date('2026-12-16T00:00:00.000Z');
const GOLDEN_FIXED_META = {
  built: '2026-12-16T00:00:00.000Z',
  commit: 'golden0',
  repoUrl: 'https://github.com/example/security-prep-kit',
  branch: 'main',
};

function walkJsonFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  function walk(curr) {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
    }
  }
  walk(dir);
  return out.sort();
}

function schemaForBuiltJson(rel) {
  if (rel === 'meta.json') return 'meta.schema.json';
  if (rel === 'catalog.json') return 'catalog.schema.json';
  if (rel === 'today.json') return 'today.schema.json';
  if (rel === 'glossary.json') return 'glossary-page.schema.json';
  if (rel === 'resources.json') return 'resources-page.schema.json';
  if (rel === 'portfolio.json') return 'portfolio.schema.json';
  if (rel === 'flashcards.json') return 'flashcards.schema.json';
  if (rel === 'labs.json') return 'labs-page.schema.json';
  if (rel === 'graph.json') return 'graph.schema.json';
  if (rel === 'search-index.json') return null; // MiniSearch serialized index
  if (rel.startsWith('tracks/')) return 'track-page.schema.json';
  if (rel.startsWith('news/')) return 'news-page.schema.json';
  if (rel.startsWith('topics/')) return 'topic-page.schema.json';
  if (rel.startsWith('cves/')) return 'cve-page.schema.json';
  if (rel.startsWith('controls/')) return 'framework-page.schema.json';
  if (rel.startsWith('regulations/')) return 'regulation-region-page.schema.json';
  if (rel.startsWith('products/')) return 'product-page.schema.json';
  if (rel.startsWith('capabilities/')) return 'capability-page.schema.json';
  if (rel.startsWith('demos/')) return 'demo-page.schema.json';
  if (rel.startsWith('pages/')) return 'markdown-page.schema.json';
  throw new Error(`No built schema mapped for output file: ${rel}`);
}

function validateBuiltDir(dataDir) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const cache = new Map();
  const files = walkJsonFiles(dataDir);
  let checked = 0;

  for (const full of files) {
    const rel = path.relative(dataDir, full).split(path.sep).join('/');
    const schemaName = schemaForBuiltJson(rel);
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));

    if (rel === 'search-index.json') {
      // Verify MiniSearch can reload the serialized index cleanly
      const idx = MiniSearch.loadJSON(JSON.stringify(data), {
        fields: ['title', 'aliases', 'tags', 'text'],
        storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text'],
      });
      if (idx.documentCount === 0) {
        throw new Error('search-index.json contains 0 documents');
      }
      checked++;
      continue;
    }

    if (!cache.has(schemaName)) {
      const s = JSON.parse(fs.readFileSync(path.join(BUILT_SCHEMAS_DIR, schemaName), 'utf8'));
      cache.set(schemaName, ajv.compile(s));
    }
    const validate = cache.get(schemaName);
    if (!validate(data)) {
      throw new Error(`Built JSON schema failure in ${rel} (${schemaName}): ${JSON.stringify(validate.errors, null, 2)}`);
    }
    checked++;
  }
  return checked;
}

function runGoldenTests() {
  const goldenInputContent = path.join(ROOT, 'tests', 'golden', 'input', 'content');
  const goldenInputImported = path.join(ROOT, 'tests', 'golden', 'input', 'imported');
  const goldenExpectedDir = path.join(ROOT, 'tests', 'golden', 'expected');

  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-golden-'));
  try {
    buildData({
      contentDir: goldenInputContent,
      importedDir: goldenInputImported,
      outDir: tmpOut,
      now: GOLDEN_FIXED_NOW,
      fixedMeta: GOLDEN_FIXED_META,
      checkIssueForm: false,
      pretty: true,
      quiet: true,
    });
    validateBuiltDir(tmpOut);

    const expectedFiles = walkJsonFiles(goldenExpectedDir);
    if (expectedFiles.length === 0) {
      throw new Error('No golden expected JSON files found in tests/golden/expected/');
    }
    for (const expFull of expectedFiles) {
      const rel = path.relative(goldenExpectedDir, expFull).split(path.sep).join('/');
      const actualFull = path.join(tmpOut, rel);
      if (!fs.existsSync(actualFull)) {
        throw new Error(`Golden test missing output file: ${rel}`);
      }
      const expText = fs.readFileSync(expFull, 'utf8');
      const actText = fs.readFileSync(actualFull, 'utf8');
      if (expText !== actText) {
        throw new Error(`Golden test mismatch in ${rel}.\nExpected length: ${expText.length}, Actual length: ${actText.length}`);
      }
    }
    console.log(`PASS golden tests (${expectedFiles.length} exact JSON snapshots matched).`);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

function runSwapDataTest() {
  const swapContent = path.join(ROOT, 'tests', 'swap-fixtures', 'content');
  const swapImported = path.join(ROOT, 'tests', 'swap-fixtures', 'imported');
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-swap-'));
  try {
    buildData({
      contentDir: swapContent,
      importedDir: swapImported,
      outDir: tmpOut,
      now: GOLDEN_FIXED_NOW,
      fixedMeta: GOLDEN_FIXED_META,
      checkIssueForm: false,
      pretty: true,
      quiet: true,
    });
    const checked = validateBuiltDir(tmpOut);

    // Assert second fixture set contents
    const catalog = JSON.parse(fs.readFileSync(path.join(tmpOut, 'catalog.json'), 'utf8'));
    if (!catalog.tracks.some((t) => t.id === 'alt-vulnerability-management' && t.name.startsWith('Alt '))) {
      throw new Error('Swap test failed: alt-vulnerability-management missing from catalog');
    }
    if (fs.existsSync(path.join(tmpOut, 'demos', 'scc-non-root.json')) || fs.existsSync(path.join(tmpOut, 'demos', 'alt-scc-non-root.json'))) {
      throw new Error('Swap test failed: removed demo scc-non-root still exists');
    }
    if (fs.existsSync(path.join(tmpOut, 'demos', 'pqc-hybrid-key-exchange.json')) || fs.existsSync(path.join(tmpOut, 'demos', 'alt-pqc-hybrid-key-exchange.json'))) {
      throw new Error('Swap test failed: removed demo pqc-hybrid-key-exchange still exists');
    }
    if (!fs.existsSync(path.join(tmpOut, 'demos', 'alt-extra-demo.json'))) {
      throw new Error('Swap test failed: added demo alt-extra-demo missing');
    }
    if (!fs.existsSync(path.join(tmpOut, 'cves', 'CVE-2026-99999.json'))) {
      throw new Error('Swap test failed: alt CVE-2026-99999 missing');
    }
    console.log(`PASS swap fixture build & schema check (${checked} JSON files validated).`);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

function runCodeScan() {
  // Collect fixture IDs & display names from content/ (excluding vocab keys & strings < 6 chars)
  const contentDir = path.join(ROOT, 'content');
  const forbidden = new Set();

  for (const full of walkYamlFiles(contentDir)) {
    const rel = path.relative(contentDir, full).split(path.sep).join('/');
    if (rel.startsWith('_vocab/') || rel === 'pulse/_sources.yaml' || rel === 'proof/manual-rules.yaml') continue;
    const parsed = parseStrictYaml(full);
    if (!parsed.data || Array.isArray(parsed.data)) continue;

    // Collect specific entity display names & IDs (tracks, segments, audiences, demos, products, CVEs)
    const addToken = (val) => {
      if (typeof val !== 'string') return;
      const trimmed = val.trim();
      if (trimmed.length >= 6) forbidden.add(trimmed);
    };

    const basename = path.basename(rel, '.yaml');
    if (
      rel.startsWith('people/segments/') ||
      rel.startsWith('people/audiences/') ||
      rel.startsWith('proof/') ||
      rel.startsWith('pulse/cves/') ||
      rel.startsWith('use-cases/') ||
      rel.startsWith('portfolio/')
    ) {
      if (basename !== '_track' && basename !== '_product' && basename !== 'releases' && basename !== 'cross-industry') {
        addToken(basename);
      }
      if (basename === '_track' || basename === '_product') {
        const folderId = rel.split('/')[1];
        addToken(folderId);
      }
      addToken(parsed.data.name);
      addToken(parsed.data.title);
      addToken(parsed.data.quote);
    }
  }

  // Scan site/src/ except strings.ts and types/generated.ts
  const srcDir = path.join(ROOT, 'site', 'src');
  const violations = [];
  function walkSrc(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkSrc(full);
      } else if (entry.isFile() && /\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const rel = path.relative(srcDir, full).split(path.sep).join('/');
        if (rel === 'strings.ts' || rel === 'types/generated.ts') continue;
        const text = fs.readFileSync(full, 'utf8');
        for (const token of forbidden) {
          if (text.includes(token)) {
            violations.push(`site/src/${rel} contains content string "${token}"`);
          }
        }
      }
    }
  }
  walkSrc(srcDir);

  if (violations.length > 0) {
    for (const v of violations) console.error(`CODE SCAN ERROR: ${v}`);
    throw new Error(`Code scan failed with ${violations.length} violation(s).`);
  }
  console.log(`PASS code scan (${forbidden.size} fixture tokens checked against site/src/).`);
}

function main() {
  // 1. Build primary data & validate every output JSON against schemas/built/
  const dataDir = path.join(ROOT, 'site', 'public', 'data');
  buildData({ outDir: dataDir, quiet: true });
  const primaryChecked = validateBuiltDir(dataDir);
  console.log(`PASS built JSON schema check (${primaryChecked} files validated against schemas/built/).`);

  // 2. Golden tests
  runGoldenTests();

  // 3. Swap fixture test
  runSwapDataTest();

  // 4. Code scan
  runCodeScan();
}

main();
