import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function main() {
  const args = process.argv.slice(2);
  let inputFile = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file' && args[i + 1]) inputFile = path.resolve(args[++i]);
  }

  let rawJson;
  let source;
  if (inputFile) {
    rawJson = fs.readFileSync(inputFile, 'utf8');
    source = path.relative(ROOT, inputFile);
  } else {
    rawJson = execFileSync('oc', ['get', 'rules.compliance', '-n', 'openshift-compliance', '-o', 'json'], {
      encoding: 'utf8',
    });
    source = 'oc get rules.compliance -n openshift-compliance -o json';
  }

  const parsed = JSON.parse(rawJson);
  const items = Array.isArray(parsed.items) ? parsed.items : Array.isArray(parsed) ? parsed : [];

  const rules = items.map((item) => {
    const anns = item.metadata?.annotations || {};
    const controls = {};
    for (const [k, v] of Object.entries(anns)) {
      if (k.startsWith('control.compliance.openshift.io/')) {
        const fw = k.slice('control.compliance.openshift.io/'.length);
        controls[fw] = String(v)
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
    const profiles = String(anns['compliance.openshift.io/profiles'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const manual = item.checkType === 'None' || Boolean(item.instructions && !item.availableFixes?.length && item.checkType !== 'Platform' && item.checkType !== 'Node');

    const entry = {
      name: item.metadata?.name || item.id || 'unnamed-rule',
      title: item.title || item.metadata?.name || 'Untitled rule',
      severity: item.severity || 'medium',
      description: item.description || '',
      rationale: item.rationale || '',
      manual,
      remediation: Array.isArray(item.availableFixes) && item.availableFixes.length > 0,
      profiles,
      controls,
    };
    if (manual && item.instructions) entry.instructions = item.instructions;
    return entry;
  });

  const outPath = path.join(ROOT, 'imported', 'compliance-operator', 'rules.yaml');
  writeImportedYaml(
    outPath,
    {
      source,
      sourceVersion: new Date().toISOString().slice(0, 10),
      license: 'BSD-3-Clause (ComplianceAsCode)',
    },
    rules,
  );
  console.log(`Imported ${rules.length} Compliance Operator rule(s) into ${path.relative(ROOT, outPath)}.`);
}

main();
