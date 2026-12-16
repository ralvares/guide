import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_STIX_URL =
  'https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json';

async function main() {
  const args = process.argv.slice(2);
  let inputFile = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file' && args[i + 1]) inputFile = path.resolve(args[++i]);
  }

  let bundle;
  let source = DEFAULT_STIX_URL;
  if (inputFile) {
    bundle = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
    source = path.relative(ROOT, inputFile);
  } else {
    const res = await fetch(DEFAULT_STIX_URL);
    if (!res.ok) throw new Error(`Failed to fetch MITRE ATT&CK STIX bundle: HTTP ${res.status}`);
    bundle = await res.json();
  }

  const techniques = (bundle.objects || [])
    .filter(
      (obj) =>
        obj.type === 'attack-pattern' &&
        !obj.revoked &&
        !obj.x_mitre_deprecated &&
        Array.isArray(obj.x_mitre_platforms) &&
        obj.x_mitre_platforms.includes('Containers'),
    )
    .map((obj) => {
      const ref = (obj.external_references || []).find((r) => r.source_name === 'mitre-attack');
      return {
        id: ref?.external_id || obj.id,
        name: obj.name,
        tactics: (obj.kill_chain_phases || []).map((k) => k.phase_name).filter(Boolean),
        url: ref?.url || 'https://attack.mitre.org/matrices/enterprise/containers/',
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const outPath = path.join(ROOT, 'imported', 'mitre', 'attack-containers.yaml');
  writeImportedYaml(
    outPath,
    {
      source,
      sourceVersion: bundle.spec_version || new Date().toISOString().slice(0, 10),
      license: 'MITRE ATT&CK Terms of Use',
    },
    techniques,
  );
  console.log(`Imported ${techniques.length} MITRE ATT&CK for Containers technique(s) into ${path.relative(ROOT, outPath)}.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
