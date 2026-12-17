import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function extractVexVersion(name, cpe) {
  const cleanedName = String(name || '').replace(/\s+for\s+RHEL\s+\d+(?:\.\d+)*\s*(?:Server)?\s*$/i, '');
  const parenMatch = cleanedName.match(/\((?:v\.?\s*)(\d+(?:\.\d+)*)\)/i);
  const trailingMatch = cleanedName.match(/(?:^|\s|v\.?\s*)(\d+(?:\.\d+)*)\s*$/i);
  const inlineMatch = cleanedName.match(/(?:^|\s)(\d+(?:\.\d+)+)(?:\s|$)/);
  const nameVer = parenMatch?.[1] || trailingMatch?.[1] || inlineMatch?.[1] || '';

  let cpeVer = '';
  if (typeof cpe === 'string' && cpe.startsWith('cpe:/')) {
    const seg = (cpe.split(':')[4] || '').trim();
    if (/^\d+(?:\.\d+)*$/.test(seg)) cpeVer = seg;
  }

  if (!nameVer) return cpeVer;
  if (!cpeVer) return nameVer;
  if (cpeVer.startsWith(`${nameVer}.`)) return cpeVer;
  return nameVer;
}

function parseCsafVex(cveId, json) {
  const updated = (json.document?.tracking?.current_release_date || new Date().toISOString()).slice(0, 10);
  const cveUrl = `https://access.redhat.com/security/cve/${cveId}`;

  // 1. Collect base products (with human name and CPE) from product_tree.branches
  const baseProductMap = new Map();
  function walkBranches(branches = []) {
    for (const b of branches) {
      if (b.product?.product_id) {
        const cpe = b.product.product_identification_helper?.cpe || '';
        const name = b.product.name || b.name || b.product.product_id;
        baseProductMap.set(b.product.product_id, { name, cpe });
      }
      if (Array.isArray(b.branches)) walkBranches(b.branches);
    }
  }
  walkBranches(json.product_tree?.branches);

  // 2. Map composite relationship full_product_name.product_id -> parent product & component
  const relMap = new Map();
  for (const rel of json.product_tree?.relationships || []) {
    const fullId = rel.full_product_name?.product_id;
    if (!fullId) continue;
    const parent = baseProductMap.get(rel.relates_to_product_reference);
    const comp = baseProductMap.get(rel.product_reference);
    relMap.set(fullId, {
      parentId: rel.relates_to_product_reference,
      parentName: parent?.name || rel.relates_to_product_reference,
      parentCpe: parent?.cpe || rel.relates_to_product_reference,
      componentName: comp?.name || rel.product_reference,
    });
  }

  // 3. Aggregate by (parentName, parentCpe, status) so each product+version appears once cleanly
  const vuln = (json.vulnerabilities || []).find((v) => v.cve === cveId) || json.vulnerabilities?.[0];
  const ps = vuln?.product_status || {};
  const remediations = vuln?.remediations || [];
  const flags = vuln?.flags || [];

  // Index remediations and flags by product_id for fast lookup
  const advByPid = new Map();
  for (const r of remediations) {
    const rhsa = r.url?.match(/RHSA-\d{4}:\d+/)?.[0] || r.details?.match(/RHSA-\d{4}:\d+/)?.[0];
    if (!rhsa) continue;
    for (const pid of r.product_ids || []) {
      if (!advByPid.has(pid)) advByPid.set(pid, new Set());
      advByPid.get(pid).add(rhsa);
    }
  }
  const flagByPid = new Map();
  for (const f of flags) {
    if (!f.label) continue;
    for (const pid of f.product_ids || []) {
      flagByPid.set(pid, f.label);
    }
  }

  const grouped = new Map();
  const statusRank = { known_affected: 0, under_investigation: 1, fixed: 2, known_not_affected: 3 };
  const statuses = ['known_affected', 'under_investigation', 'fixed', 'known_not_affected'];

  for (const st of statuses) {
    for (const pid of ps[st] || []) {
      const rel = relMap.get(pid);
      const base = baseProductMap.get(pid);
      const name = (rel?.parentName || base?.name || pid).trim();
      const cpe = (rel?.parentCpe || base?.cpe || pid).trim();
      const version = extractVexVersion(name, cpe);
      const groupKey = `${name}||${cpe}`;

      if (!grouped.has(groupKey)) {
        grouped.set(groupKey, {
          name,
          cpe,
          version,
          status: st,
          fixed_versions: new Set(),
          advisories: new Set(),
          justification: '',
        });
      }
      const g = grouped.get(groupKey);
      if (statusRank[st] < statusRank[g.status]) {
        g.status = st;
      }
      for (const adv of advByPid.get(pid) || []) g.advisories.add(adv);
      if (st === 'fixed' && rel?.componentName && g.fixed_versions.size < 3) {
        const shortComp = rel.componentName.replace(/@sha256:[a-f0-9]+.*/i, '');
        g.fixed_versions.add(shortComp);
      }
      if (!g.justification && flagByPid.has(pid)) {
        g.justification = flagByPid.get(pid);
      }
    }
  }

  const productsRaw = [...grouped.values()]
    .map((g) => ({
      name: g.name,
      cpe: g.cpe,
      version: g.version,
      status: g.status,
      fixed_versions: [...g.fixed_versions].sort(),
      advisories: [...g.advisories].sort(),
      ...(g.status === 'known_not_affected' && g.justification ? { justification: g.justification } : {}),
    }));

  // Disambiguate identical display names differentiated by ::elN streams (e.g. ::el8 vs ::el9)
  // or distinct minor versions (e.g. RHEL 10.1 vs 10.2 sharing "(v. 10)").
  const nameCounts = new Map();
  for (const p of productsRaw) nameCounts.set(p.name, (nameCounts.get(p.name) ?? 0) + 1);
  const products = productsRaw
    .map((p) => {
      if ((nameCounts.get(p.name) ?? 0) > 1) {
        const elMatch = p.cpe.match(/::el(\d+)\b/i);
        if (elMatch && !new RegExp(`RHEL\\s*${elMatch[1]}`, 'i').test(p.name)) {
          return { ...p, name: `${p.name} (RHEL ${elMatch[1]})` };
        }
        if (p.version && !p.name.includes(p.version)) {
          return { ...p, name: `${p.name} (${p.version})` };
        }
        return { ...p, name: `${p.name} [${p.cpe}]` };
      }
      return p;
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.status.localeCompare(b.status));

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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
