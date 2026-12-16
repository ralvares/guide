import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { parseStrictYaml, walkYamlFiles } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FORM_PATH = path.join(ROOT, '.github', 'ISSUE_TEMPLATE', 'add-question.yml');

function main() {
  const segmentsDir = path.join(ROOT, 'content', 'people', 'segments');
  const tracksDir = path.join(ROOT, 'content', 'use-cases');

  const segmentNames = walkYamlFiles(segmentsDir)
    .map((f) => parseStrictYaml(f).data?.name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const trackEntries = walkYamlFiles(tracksDir)
    .filter((f) => path.basename(f) === '_track.yaml')
    .map((f) => parseStrictYaml(f).data)
    .filter(Boolean)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name));

  const trackNames = trackEntries.map((t) => t.name);

  const formParsed = parseStrictYaml(FORM_PATH);
  if (formParsed.errors.length > 0 || !formParsed.data) {
    throw new Error(`Could not parse ${FORM_PATH}: ${formParsed.errors.map((e) => e.message).join('; ')}`);
  }

  const form = formParsed.data;
  for (const field of form.body ?? []) {
    if (field.id === 'segment') {
      field.attributes.options = segmentNames;
    } else if (field.id === 'track') {
      field.attributes.options = trackNames;
    }
  }

  fs.writeFileSync(FORM_PATH, YAML.stringify(form, { lineWidth: 120 }), 'utf8');
  console.log(`Synced ${path.relative(ROOT, FORM_PATH)}: ${segmentNames.length} segments, ${trackNames.length} tracks.`);
}

main();
