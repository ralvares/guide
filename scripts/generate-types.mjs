import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'json-schema-to-typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUILT_SCHEMAS_DIR = path.join(ROOT, 'schemas', 'built');
const OUTPUT_FILE = path.join(ROOT, 'site', 'src', 'types', 'generated.ts');

async function main() {
  const files = fs
    .readdirSync(BUILT_SCHEMAS_DIR)
    .filter((f) => f.endsWith('.schema.json'))
    .sort();

  const sections = [
    '/* eslint-disable */',
    '// Auto-generated from schemas/built/*.schema.json by scripts/generate-types.mjs.',
    '// Do not edit manually.',
    '',
  ];

  for (const file of files) {
    const schema = JSON.parse(fs.readFileSync(path.join(BUILT_SCHEMAS_DIR, file), 'utf8'));
    const ts = await compile(schema, schema.title || path.basename(file, '.schema.json'), {
      bannerComment: '',
      additionalProperties: false,
      style: { singleQuote: true },
    });
    sections.push(`// Source: schemas/built/${file}\n${ts.trim()}\n`);
  }

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, sections.join('\n'), 'utf8');
  console.log(`Generated ${path.relative(ROOT, OUTPUT_FILE)} from ${files.length} built schemas.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
