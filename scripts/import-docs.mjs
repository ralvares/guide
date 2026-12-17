import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeImportedYaml } from './lib/imported-writer.mjs';
import { parseStrictYaml } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DOCS_PRODUCT_SLUG = {
  ocp: 'openshift_container_platform',
  rhacs: 'red_hat_advanced_cluster_security_for_kubernetes',
  acm: 'red_hat_advanced_cluster_management_for_kubernetes',
  quay: 'red_hat_quay',
  'service-mesh': 'red_hat_openshift_service_mesh',
  lightspeed: 'red_hat_openshift_lightspeed',
};

const PRODUCT_TITLE_OVERRIDES = {
  ocp: { 'product-title': 'OpenShift Container Platform', 'product-title-short': 'OpenShift' },
  rhacs: { 'product-title': 'Red Hat Advanced Cluster Security for Kubernetes', 'product-title-short': 'RHACS' },
  acm: { 'product-title': 'Red Hat Advanced Cluster Management for Kubernetes', 'product-title-short': 'RHACM' },
  quay: { 'product-title': 'Red Hat Quay', 'product-title-short': 'Quay' },
  'service-mesh': { 'product-title': 'Red Hat OpenShift Service Mesh', 'product-title-short': 'Service Mesh' },
  lightspeed: { 'product-title': 'Red Hat OpenShift Lightspeed', 'product-title-short': 'Lightspeed' },
};

const KNOWN_ATTRS = {
  'product-title': 'OpenShift Container Platform',
  'product-title-short': 'OpenShift',
  'ocp-short': 'OpenShift',
  ocp: 'OpenShift Container Platform',
  'rhacs-short': 'RHACS',
  'rhacs-full': 'Red Hat Advanced Cluster Security for Kubernetes',
  'cert-manager-operator': 'cert-manager Operator for Red Hat OpenShift',
  'cert-manager-operator-full': 'cert-manager Operator for Red Hat OpenShift',
  'external-secrets-operator': 'External Secrets Operator for Red Hat OpenShift',
  'secrets-store-driver': 'Secrets Store CSI Driver Operator',
  'compliance-operator': 'Compliance Operator',
  'file-integrity-operator': 'File Integrity Operator',
  'security-profiles-operator': 'Security Profiles Operator',
  'ztwim-short': 'Zero Trust Workload Identity Manager',
  'nbde-tang': 'NBDE Tang Server Operator',
  'oadp-short': 'OADP',
  'osc-full': 'OpenShift sandboxed containers',
  'osc-short': 'OpenShift sandboxed containers',
  'sm-product-name': 'Red Hat OpenShift Service Mesh',
  'acm-short': 'Red Hat Advanced Cluster Management',
  'aap-short': 'Ansible Automation Platform',
  'gk-op': 'Gatekeeper Operator',
  'gatekeeper-operator': 'Gatekeeper Operator',
  mce: 'multicluster engine for Kubernetes',
  'mce-short': 'multicluster engine',
};

function walkAdoc(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'modules' || entry.name === 'snippets' || entry.name === '_attributes') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkAdoc(full));
    else if (entry.name.endsWith('.adoc')) out.push(full);
  }
  return out.sort();
}

function loadRepoAttrs(repoDir, product) {
  const attrs = { ...KNOWN_ATTRS, ...(PRODUCT_TITLE_OVERRIDES[product] ?? {}) };
  const candidates = [
    path.join(repoDir, '_attributes', 'common-attributes.adoc'),
    path.join(repoDir, 'security', '_attributes', 'common-attributes.adoc'),
    path.join(repoDir, 'modules', 'attributes.adoc'),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    for (const m of raw.matchAll(/^:([a-zA-Z0-9_-]+):\s+(.+)$/gm)) {
      if (!attrs[m[1]]) attrs[m[1]] = m[2].trim();
    }
  }
  return attrs;
}

function cleanAdocText(s, attrs) {
  let out = String(s || '');
  out = out
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/(?:ifdef|ifndef|endif)::[^\[]*\[[^\]]*\]/g, '')
    .replace(/include::[^\[]*\[[^\]]*\]/g, '')
    .replace(/^\s*(?:====+|----+)\s*$/gm, '')
    .replace(/:![a-zA-Z0-9_-]+:/g, '');
  // Resolve attributes up to 2 passes
  for (let pass = 0; pass < 2; pass++) {
    out = out.replace(/\{([a-zA-Z0-9_-]+)\}/g, (_m, k) => attrs[k] ?? '');
  }
  return out
    .replace(/link:[^\[]+\[([^\]]+)\]/g, '$1')
    .replace(/xref:[^\[]+\[([^\]]+)\]/g, '$1')
    .replace(/^\s*(?:\.|-)\s+/gm, '')
    .replace(/^\s*\.(?:Prerequisites|Procedure|Verification|Additional resources)\b/gm, '')
    .replace(/^([^:\n]+)::\s+/gm, '$1: ')
    .replace(/::\s*$/gm, '')
    .replace(/[*_`]+/g, '')
    .replace(/\bRedHat\b/g, 'Red Hat')
    .replace(/\s+([.,])/g, '$1')
    .replace(/([^.])\.\.(?!\.)/g, '$1.')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAdocTopic(rootDir, filePath, product, version, attrs) {
  const rel = path.relative(rootDir, filePath).split(path.sep).join('/').replace(/\.adoc$/, '');
  const raw = fs.readFileSync(filePath, 'utf8');
  const titleMatch = raw.match(/^=\s+(.+)$/m);
  const title = cleanAdocText(titleMatch ? titleMatch[1] : path.basename(rel), attrs) || path.basename(rel);
  const headings = [...raw.matchAll(/^={2,6}[ \t]+(.+)$/gm)]
    .map((m) => cleanAdocText(m[1], attrs))
    .filter((h) => h && h.length >= 3 && h.length <= 120 && /[a-zA-Z0-9]/.test(h) && !/:$/.test(h) && h !== 'Additional resources' && !/^\.[A-Z]/.test(h))
    .slice(0, 12);

  const summaryMatch = raw
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .find(
      (p) =>
        p &&
        !p.startsWith('=') &&
        !p.startsWith('====') &&
        !p.startsWith('----') &&
        !p.startsWith('|') &&
        !p.startsWith(':') &&
        !p.startsWith('[') &&
        !p.startsWith('//') &&
        !p.startsWith('toc::') &&
        !p.startsWith('include::') &&
        !p.startsWith('ifdef::') &&
        !p.startsWith('ifndef::') &&
        !p.startsWith('endif::') &&
        !/::\s*$/.test(p) &&
        !/^\.[A-Z]/.test(p),
    );

  let summary = cleanAdocText(summaryMatch || title, attrs).slice(0, 280).trim() || title;
  if (summary.length < 10) summary = title;

  const techPreview = /Technology Preview|TechPreview|snippets\/technology-preview/i.test(raw);
  const slug = DOCS_PRODUCT_SLUG[product] || product;
  const url = `https://docs.redhat.com/en/documentation/${slug}/${version}/html/${rel}`;
  return { id: rel, title, headings, summary, tech_preview: techPreview, url };
}

function discoverLatestBranches(sources) {
  const byRepo = new Map();
  for (const s of sources) {
    if (!byRepo.has(s.repo)) byRepo.set(s.repo, []);
    byRepo.get(s.repo).push(s);
  }
  console.log('# Latest upstream documentation branches (via git ls-remote)\n');
  for (const [repo, items] of byRepo.entries()) {
    const out = execFileSync('git', ['ls-remote', '--heads', repo], { encoding: 'utf8' });
    const branches = out
      .split('\n')
      .map((l) => l.split('\t')[1]?.replace('refs/heads/', ''))
      .filter(Boolean);
    for (const s of items) {
      const m = s.ref.match(/^(.*?)(\d+(?:\.\d+)*)(.*)$/);
      let matching = [];
      if (m) {
        const esc = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const [, prefix, , suffix] = m;
        if (prefix || suffix) {
          const pattern = new RegExp(`^${esc(prefix)}\\d+(?:\\.\\d+)*${esc(suffix)}$`);
          matching = branches
            .filter((b) => pattern.test(b) && !b.includes('archive') && !b.includes('revert') && !b.includes('backup'))
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        }
      }
      const newest = matching[matching.length - 1] || s.ref;
      console.log(`- ${s.product} (${s.version}): configured=${s.ref} | newest_detected=${newest}`);
    }
  }
}

function harvestFiles(tmp, relPaths, product, version, attrs) {
  const files = relPaths
    ? relPaths.flatMap((p) => {
        const target = path.join(tmp, p);
        if (!fs.existsSync(target)) return [];
        return fs.statSync(target).isDirectory() ? walkAdoc(target) : target.endsWith('.adoc') ? [target] : [];
      })
    : walkAdoc(tmp);

  const seenIds = new Set();
  const topics = [];
  for (const f of files) {
    const t = parseAdocTopic(tmp, f, product, version, attrs);
    if (!seenIds.has(t.id)) {
      seenIds.add(t.id);
      topics.push(t);
    }
  }
  return topics;
}

function main() {
  const args = process.argv.slice(2);
  const discoverOnly = args.includes('--discover');
  const getFlag = (flag) => {
    const idx = args.indexOf(flag);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
  };
  const productFilter = getFlag('--product');
  const versionFilter = getFlag('--version');
  const sourcesPath = path.join(ROOT, 'imported', 'docs', '_sources.yaml');
  let sources = parseStrictYaml(sourcesPath).data || [];
  if (sources.length === 0) {
    console.log('No documentation repositories configured in imported/docs/_sources.yaml.');
    return;
  }

  if (productFilter || versionFilter) {
    sources = sources.filter(
      (s) => (!productFilter || s.product === productFilter) && (!versionFilter || String(s.version) === String(versionFilter)),
    );
    if (sources.length === 0) {
      console.error(`No matching entries in imported/docs/_sources.yaml for product=${productFilter ?? '*'} version=${versionFilter ?? '*'}`);
      process.exit(1);
    }
  }

  if (discoverOnly) {
    discoverLatestBranches(sources);
    return;
  }

  for (const src of sources) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-docs-'));
    try {
      const docPaths = Array.isArray(src.paths) && src.paths.length > 0 ? src.paths : null;
      const rnPaths = Array.isArray(src.release_notes_paths) && src.release_notes_paths.length > 0 ? src.release_notes_paths : null;
      const sparseSet = [...new Set([...(docPaths || []), ...(rnPaths || []), '_attributes', 'modules/attributes.adoc'])];

      if (docPaths) {
        execFileSync(
          'git',
          ['clone', '--depth', '1', '--filter=blob:none', '--sparse', '--branch', src.ref, src.repo, tmp],
          { stdio: 'pipe' },
        );
        execFileSync('git', ['-C', tmp, 'sparse-checkout', 'set', '--no-cone', ...sparseSet], { stdio: 'pipe' });
      } else {
        execFileSync('git', ['clone', '--depth', '1', '--branch', src.ref, src.repo, tmp], { stdio: 'pipe' });
      }

      const attrs = loadRepoAttrs(tmp, src.product);
      const topics = harvestFiles(tmp, docPaths, src.product, src.version, attrs);
      const outPath = path.join(ROOT, 'imported', 'docs', src.product, `${src.version}.yaml`);
      writeImportedYaml(
        outPath,
        {
          source: `${src.repo} (${src.ref})`,
          sourceVersion: src.version,
          license: 'Apache-2.0 (Red Hat Documentation)',
        },
        topics,
      );
      console.log(`Harvested ${topics.length} doc topics -> ${path.relative(ROOT, outPath)}`);

      if (rnPaths) {
        const rnTopics = harvestFiles(tmp, rnPaths, src.product, src.version, attrs);
        if (rnTopics.length > 0) {
          const rnPath = path.join(ROOT, 'imported', 'docs', src.product, `${src.version}-whats-new.yaml`);
          writeImportedYaml(
            rnPath,
            {
              source: `${src.repo} (${src.ref})`,
              sourceVersion: `${src.version} release notes`,
              license: 'Apache-2.0 (Red Hat Documentation)',
            },
            rnTopics,
          );
          console.log(`Harvested ${rnTopics.length} release-note topics -> ${path.relative(ROOT, rnPath)}`);
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}

main();
