import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseCsafVex(cveId, json) {
  const updated = (json.document?.tracking?.current_release_date || new Date().toISOString()).slice(0, 10);
  const cveUrl = `https://access.redhat.com/security/cve/${cveId}`;

  // Build product ID -> { name, cpe, version } map from product_tree
  const prodMap = new Map();
  function walkBranches(branches = []) {
    for (const b of branches) {
      if (b.product?.product_id) {
        prodMap.set(b.product.product_id, {
          name: b.product.name || b.name || b.product.product_id,
          cpe: b.product.product_identification_helper?.cpe || b.product.product_id,
          version: b.category === 'product_version' ? b.name : '',
        });
      }
      if (Array.isArray(b.branches)) walkBranches(b.branches);
    }
  }
  walkBranches(json.product_tree?.branches);

  const products = [];
  const vuln = (json.vulnerabilities || []).find((v) => v.cve === cveId) || json.vulnerabilities?.[0];
  const ps = vuln?.product_status || {};
  const remediations = vuln?.remediations || [];
  const flags = vuln?.flags || [];

  const statuses = ['fixed', 'known_affected', 'known_not_affected', 'under_investigation'];
  for (const st of statuses) {
    for (const pid of ps[st] || []) {
      const info = prodMap.get(pid) || { name: pid, cpe: pid, version: '' };
      const relRem = remediations.filter((r) => (r.product_ids || []).includes(pid));
      const advisories = relRem
        .map((r) => r.url?.match(/RHSA-\d{4}:\d+/)?.[0] || r.details?.match(/RHSA-\d{4}:\d+/)?.[0])
        .filter(Boolean);
      const relFlag = flags.find((f) => (f.product_ids || []).includes(pid));
      products.push({
        name: info.name,
        cpe: info.cpe,
        version: info.version,
        status: st,
        fixed_versions: st === 'fixed' ? [info.version].filter(Boolean) : [],
        advisories: [...new Set(advisories)],
        ...(relFlag?.label ? { justification: relFlag.label } : {}),
      });
    }
  }

  return {
    cve: cveId,
    found: true,
    updated,
    url: cveUrl,
    products,
  };
}

async function main() {
  const cveId = process.argv[2];
  if (!cveId || !/^CVE-\d{4}-\d{4,}$/.test(cveId)) {
    console.error('Usage: npm run import:vex -- CVE-YYYY-NNNNN');
    process.exit(1);
  }
  const year = cveId.split('-')[1];
  const vexUrl = `https://security.access.redhat.com/data/csaf/v2/vex/${year}/${cveId.toLowerCase()}.json`;
  const outPath = path.join(ROOT, 'imported', 'vex', year, `${cveId}.yaml`);
  const today = new Date().toISOString().slice(0, 10);

  let payload;
  let sourceVersion = today;
  const res = await fetch(vexUrl);
  if (res.status === 404) {
    payload = {
      cve: cveId,
      found: false,
      updated: today,
      url: `https://access.redhat.com/security/cve/${cveId}`,
      products: [],
    };
    sourceVersion = 'not-found';
  } else if (!res.ok) {
    throw new Error(`Failed to fetch ${vexUrl}: HTTP ${res.status}`);
  } else {
    const json = await res.json();
    payload = parseCsafVex(cveId, json);
    sourceVersion = json.document?.tracking?.version || payload.updated;
  }

  writeImportedYaml(
    outPath,
    {
      source: vexUrl,
      sourceVersion,
      imported: today,
      license: 'Red Hat Security Data (CSAF VEX)',
    },
    payload,
  );
  console.log(`Wrote ${path.relative(ROOT, outPath)} (found=${payload.found}, ${payload.products.length} product entries).`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
