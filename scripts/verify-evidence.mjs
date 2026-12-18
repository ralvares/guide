import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';
import { MANIFEST_REL_PATH } from './lib/docs-cache.mjs';
import { EVIDENCE_MAP_REL_PATH, verifyEvidenceMap } from './lib/evidence.mjs';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function collectRequiredIds() {
  const featureFiles = fg.sync('content/portfolio/*/features/*.yaml', { cwd: ROOT }).sort();
  const requiredFeatureIds = featureFiles.map((f) => {
    const parts = f.split('/');
    return `${parts[2]}/${path.basename(parts[4], '.yaml')}`;
  });

  const releaseFiles = fg.sync('content/portfolio/*/releases.yaml', { cwd: ROOT }).sort();
  const requiredReleaseKeys = [];
  for (const rf of releaseFiles) {
    const prod = rf.split('/')[2];
    const data = parseStrictYaml(path.join(ROOT, rf)).data;
    for (const rel of data?.releases || []) {
      requiredReleaseKeys.push(`${prod}@${rel.version}`);
    }
  }

  const manifest = parseStrictYaml(path.join(ROOT, MANIFEST_REL_PATH)).data;
  const requiredComplianceIds = (manifest?.compliance || [])
    .filter((c) => c.access !== 'restricted' && Array.isArray(c.guides) && c.guides.length > 0)
    .map((c) => c.id)
    .sort();

  return { requiredFeatureIds, requiredReleaseKeys, requiredComplianceIds };
}

function main() {
  const structuralOnly = process.argv.includes('--structural');
  const mapPath = path.join(ROOT, EVIDENCE_MAP_REL_PATH);
  if (!fs.existsSync(mapPath)) {
    console.error(`FAIL docs:verify-evidence — missing ${EVIDENCE_MAP_REL_PATH}`);
    process.exit(1);
  }
  const evidenceMap = parseStrictYaml(mapPath).data;
  const { requiredFeatureIds, requiredReleaseKeys, requiredComplianceIds } = collectRequiredIds();
  const { errors, checkedQuotes, checkedClaims } = verifyEvidenceMap({
    rootDir: ROOT,
    evidenceMap,
    requiredFeatureIds,
    requiredReleaseKeys,
    requiredComplianceIds,
    structuralOnly,
    requireClaims: true,
  });

  if (errors.length > 0) {
    console.error(
      `FAIL docs:verify-evidence — ${errors.length} error(s) across ${requiredFeatureIds.length} features, ${requiredReleaseKeys.length} releases, and ${requiredComplianceIds.length} open compliance sources:`,
    );
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(
    `PASS docs:verify-evidence (${structuralOnly ? 'structural' : 'full verbatim + page'}) — 100% coverage (${requiredFeatureIds.length} features, ${requiredReleaseKeys.length} releases, ${requiredComplianceIds.length} open compliance sources) with ${checkedClaims} atomic claims & ${checkedQuotes} verbatim quotes verified.`,
  );
}

main();
