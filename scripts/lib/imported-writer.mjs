import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

/**
 * Write a script-generated YAML file under imported/ with the exact 5-line header
 * and sha256 checksum required by docs/yaml-reference.md section 17.
 */
export function writeImportedYaml(fullPath, { source, sourceVersion, imported, license }, data) {
  const doc = new YAML.Document(data);
  YAML.visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value === 'string' && (/^\d{4}-\d{2}-\d{2}$/.test(node.value) || /^\d+(?:\.\d+)+$/.test(node.value))) {
        node.type = YAML.Scalar.QUOTE_DOUBLE;
      }
    },
  });
  const body = doc.toString({ lineWidth: 120 });
  const hash = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
  const today = imported || new Date().toISOString().slice(0, 10);
  const header = [
    `# source: ${source}`,
    `# source_version: ${sourceVersion}`,
    `# imported: ${today}`,
    `# license: ${license}`,
    `# checksum: sha256:${hash}`,
  ].join('\n');
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, `${header}\n${body}`, 'utf8');
}
