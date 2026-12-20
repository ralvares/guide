#!/usr/bin/env node
/**
 * Deterministic Zero-Memory-Reliance Invariant Audit Engine (`npm run audit:strict`).
 * Enforces every structural, compliance, technical, CLI, completeness, hygiene,
 * and search-ranking invariant across ALL 8 pillars of the Red Hat Security Field Guide.
 * Exits 1 on any objective violation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import MiniSearch from 'minisearch';
import { walkYamlFiles } from './lib/yaml-loader.mjs';
import {
  FORBIDDEN_CONTENT_PHRASES,
  VENDOR_NEUTRAL_CONCEPT_FORBIDDEN_RE,
  findNarrativeSpecDuplications,
  lintShellCli,
} from './lib/audit-guards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const IMPORTED_DIR = path.join(ROOT, 'imported');
const DATA_DIR = path.join(ROOT, 'site', 'public', 'data');

const failures = [];
let checksRun = 0;

function check(pillar, id, condition, detail) {
  checksRun++;
  if (!condition) {
    failures.push({ pillar, id, detail });
  }
}

function readYaml(relPath) {
  const full = path.join(ROOT, relPath);
  const raw = fs.readFileSync(full, 'utf8');
  return YAML.parse(raw, { strict: true, uniqueKeys: true });
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, relPath), 'utf8'));
}

function hasRawMarkdown(str) {
  if (typeof str !== 'string') return false;
  return /\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/|(^|[^*\w])\*[^*\s\n][^*\n]*\*(?!\*)/.test(str);
}

function hasBadTypography(str) {
  if (typeof str !== 'string') return false;
  return /[\u2018\u2019\u201C\u201D\u2011]/.test(str);
}

function walkStrings(obj, cb, trail = '') {
  if (typeof obj === 'string') {
    cb(obj, trail);
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => walkStrings(v, cb, `${trail}[${i}]`));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      walkStrings(v, cb, trail ? `${trail}.${k}` : k);
    }
  }
}

// ============================================================================
// PILLAR 1: Strict YAML 1.2, Plain-Text Hygiene, URLs & Absolutes
// ============================================================================
const allYamlFiles = [...walkYamlFiles(CONTENT_DIR), ...walkYamlFiles(IMPORTED_DIR)];
const PLAIN_TEXT_KEYS = new Set([
  'say_it_like_this',
  'why_they_ask',
  'talk_track_30s',
  'coverage_note',
  'resolution_note',
  'customer_responsibility',
  'scope_and_isolation',
  'headline',
  'evidence',
  'ask',
  'listen_for',
  'they_say',
  'reply',
  'risk',
  'metric',
  'effort',
  'money',
]);

for (const full of allYamlFiles) {
  const rel = path.relative(ROOT, full).split(path.sep).join('/');
  const raw = fs.readFileSync(full, 'utf8');
  let parsed;
  try {
    parsed = YAML.parse(raw, { strict: true, uniqueKeys: true });
  } catch (err) {
    check('Pillar 1: YAML', rel, false, `Strict YAML 1.2 parse error: ${err.message}`);
    continue;
  }

  // Curly quotes & U+2011 across all content/
  if (rel.startsWith('content/')) {
    walkStrings(parsed, (val, trail) => {
      if (hasBadTypography(val)) {
        check('Pillar 1: Typography', `${rel}:${trail}`, false, 'Contains curly quote or U+2011 non-breaking hyphen');
      }
      if (/\b(TODO|FIXME|TBD)\b/.test(val)) {
        check('Pillar 1: Placeholders', `${rel}:${trail}`, false, 'Contains TODO/FIXME/TBD placeholder');
      }
      if (/https?:\/\/[^\s]*docs\.redhat\.com\/[^\s]*\/latest(\/|$)/i.test(val)) {
        check('Pillar 1: URLs', `${rel}:${trail}`, false, 'Contains deprecated /latest segment on docs.redhat.com');
      }
      if (/https?:\/\/[^\s]*docs\.redhat\.com\/[^\s]*\/pdfs\/[^\s]+\.pdf/i.test(val)) {
        check('Pillar 1: URLs', `${rel}:${trail}`, false, 'Contains nonexistent Docs 2.0 /pdfs/*.pdf URL');
      }
      if (/^https:\/\/packages\.redhat\.com(?:\/trusted-libraries)?\/?$/i.test(val.trim())) {
        check('Pillar 1: URLs', `${rel}:${trail}`, false, 'Uses non-browser packages.redhat.com URL (404 in browser) instead of live HTTP 200 https://docs.redhat.com/en/documentation/red_hat_trusted_libraries/');
      }
      if (/github\.com\/[^\s]*\.adoc/i.test(val)) {
        check('Pillar 1: URLs', `${rel}:${trail}`, false, 'Contains banned external GitHub .adoc lab/doc link');
      }
      if (/\b(achieves full compliance|makes you compliant|guarantees compliance|immutable API audit logs)\b/i.test(val)) {
        check('Pillar 1: Absolutes', `${rel}:${trail}`, false, `Contains banned compliance/log overclaim: "${val.slice(0, 100)}"`);
      }
      // Bare shortcodes in prose (skip keys/ids/urls/aliases)
      if (
        !trail.endsWith('url') &&
        !trail.endsWith('source') &&
        !trail.endsWith('docs') &&
        !trail.startsWith('aliases') &&
        !trail.startsWith('variants') &&
        !/^https?:\/\//.test(val)
      ) {
        if (/\b(Runc|Crun)\b/.test(val)) {
          check('Pillar 1: Naming', `${rel}:${trail}`, false, 'Use lowercase runc/crun instead of capitalized Runc/Crun');
        }
        if (/(?<![-/A-Za-z0-9])\b(ACS|ACM|TPA|TAS)\b(?![-/A-Za-z0-9])/.test(val) && !rel.endsWith('_product.yaml') && !rel.startsWith('content/compliance/frameworks/')) {
          check('Pillar 1: Naming', `${rel}:${trail}`, false, `Bare flagship shortcode (use RHACS/RHACM/RHTPA/RHTAS): "${val.slice(0, 100)}"`);
        }
      }
      // Plain-text UI fields must not contain raw Markdown
      const leafKey = trail.split('.').pop()?.replace(/\[\d+\]$/, '') ?? '';
      const isPlainNewsAskAnswer = rel.startsWith('content/pulse/news/') && (trail.includes('they_will_ask') || trail.startsWith('audiences.'));
      const isPlainQuestionAudience = rel.includes('/questions/') && trail.startsWith('audiences.');
      const isPlainFeatureSummary = rel.includes('/features/') && leafKey === 'summary';
      const isPlainLabSummaryOrStepTitle =
        rel === 'content/learn/labs.yaml' && (leafKey === 'summary' || /\.steps\[\d+\]\.title$/.test(trail));
      const isPlainDemoField =
        rel.startsWith('content/proof/') &&
        (/\.(say|show|expect)$/.test(trail) ||
          trail.startsWith('if_it_fails') ||
          trail === 'environment.needs' ||
          trail === 'proof');
      const isPlainGapStatement = rel.startsWith('content/gaps/') && leafKey === 'statement';
      const isPlainReleaseDeprecation = rel.endsWith('/releases.yaml') && trail.includes('.deprecations[');
      const isPlainProductSummary = rel.endsWith('/_product.yaml') && leafKey === 'summary';
      const isPlainSolutionLayer = trail.startsWith('solution_layers.');
      const isPlainStory = trail.startsWith('story.');
      const isPlainSegNote = trail.startsWith('segment_notes.');
      const isPlainAuditorGuidance = trail.startsWith('auditor_guidance.');

      if (
        PLAIN_TEXT_KEYS.has(leafKey) ||
        isPlainNewsAskAnswer ||
        isPlainQuestionAudience ||
        isPlainFeatureSummary ||
        isPlainLabSummaryOrStepTitle ||
        isPlainDemoField ||
        isPlainGapStatement ||
        isPlainReleaseDeprecation ||
        isPlainProductSummary ||
        isPlainSolutionLayer ||
        isPlainStory ||
        isPlainSegNote ||
        isPlainAuditorGuidance
      ) {
        if (hasRawMarkdown(val)) {
          check('Pillar 1: Raw Markdown', `${rel}:${trail}`, false, `Raw Markdown in plain-text UI field: "${val.slice(0, 100)}"`);
        }
      }
    });
  }
}

// ============================================================================
// PILLAR 2: Frameworks, Controls, Hubs, Regulations & Compliance Operator Rules
// ============================================================================
const catalog = readJson('catalog.json');
const ENTERPRISE_FRAMEWORKS = new Set(['pci-dss-4', 'nerc-cip', 'nist-800-53-r5', 'cis-controls-v8', 'iso-27001-2022']);

for (const fwMeta of catalog.frameworks) {
  const fw = readJson(`controls/${fwMeta.id}.json`);
  const ag = fw.auditor_guidance;
  check(
    'Pillar 2: Compliance',
    `framework:${fw.id}:auditor_guidance`,
    Boolean(
      ag &&
        ag.scope_and_isolation?.length > 20 &&
        Array.isArray(ag.what_auditors_ask) &&
        ag.what_auditors_ask.length >= 2 &&
        Array.isArray(ag.dont_say_this) &&
        ag.dont_say_this.length >= 2 &&
        Array.isArray(ag.evidence_artifacts) &&
        ag.evidence_artifacts.length >= 2,
    ),
    'Missing or incomplete auditor_guidance on compiled framework page',
  );

  const autoCount = fw.controls.filter((c) => c.resolution === 'automatic').length;
  const viaCount = fw.controls.filter((c) => c.resolution === 'via-product').length;
  const rulesTotal = fw.controls.reduce((sum, c) => sum + (c.rules?.length ?? 0), 0);

  if ((fw.scannable_by ?? []).length > 0) {
    check(
      'Pillar 2: Compliance',
      `framework:${fw.id}:scannable_has_technical_controls`,
      autoCount + viaCount > 0,
      `Framework declares scannable_by=${JSON.stringify(fw.scannable_by)} but has 0 automatic/via-product controls`,
    );
    check(
      'Pillar 2: Compliance',
      `framework:${fw.id}:scannable_has_mapped_rules`,
      rulesTotal > 0,
      `Framework declares scannable_by=${JSON.stringify(fw.scannable_by)} but has 0 mapped Compliance Operator rules`,
    );
  }

  if (ENTERPRISE_FRAMEWORKS.has(fw.id)) {
    check(
      'Pillar 2: Compliance',
      `framework:${fw.id}:no_enterprise_automatic`,
      autoCount === 0,
      `Enterprise framework has ${autoCount} controls marked automatic (must be via-product or process)`,
    );
    check(
      'Pillar 2: Compliance',
      `framework:${fw.id}:has_via_product`,
      viaCount > 0,
      'Enterprise framework has 0 via-product controls despite mapped platform technical slices',
    );
  }

  if (fw.id === 'pci-dss-4') {
    for (const p of fw.scannable_by ?? []) {
      check(
        'Pillar 2: Compliance',
        `framework:pci-dss-4:no_retired_v3_profile:${p}`,
        p !== 'ocp4-pci-dss' && p !== 'ocp4-pci-dss-node',
        `Retired PCI DSS v3.2.1 profile "${p}" listed on PCI DSS v4.0.1`,
      );
    }
  }
  // Verify any "catalogues N" number in auditor_guidance matches actual control count
  const agText = JSON.stringify(fw.auditor_guidance ?? {});
  const catMatch = agText.match(/\bcatalogues\s+(\d+)\b/i);
  if (catMatch) {
    check(
      'Pillar 2: Compliance',
      `framework:${fw.id}:catalogued_count_matches`,
      Number(catMatch[1]) === fw.controls.length,
      `auditor_guidance claims "catalogues ${catMatch[1]}" but controls.yaml has ${fw.controls.length} controls`,
    );
  }
  for (const [hid, hData] of Object.entries(fw.hub_data ?? {})) {
    if (hData.compliance_blueprint) {
      const platIds = new Set((hData.compliance_blueprint.platform_capabilities ?? []).map((x) => x.id));
      for (const a of hData.compliance_blueprint.addon_capabilities ?? []) {
        check(
          'Pillar 2: Blueprint',
          `framework:${fw.id}:hub:${hid}:no_overlap:${a.id}`,
          !platIds.has(a.id),
          `Capability ${a.id} appears in both platform_capabilities and addon_capabilities`,
        );
      }
    }
  }

  for (const c of fw.controls) {
    // Hard invariant: ZERO controls with mapped Compliance Operator rules may be resolution: process
    if ((c.rules?.length ?? 0) > 0) {
      check(
        'Pillar 2: Compliance',
        `control:${c.id}:rule_not_process`,
        c.resolution !== 'process',
        `Control has ${c.rules.length} mapped Compliance Operator rule(s) but is labeled resolution: process`,
      );
    }
    if (c.resolution === 'process') {
      check(
        'Pillar 2: Compliance',
        `control:${c.id}:process_has_note`,
        Boolean(c.resolution_note && c.resolution_note.length > 10),
        'Process control is missing resolution_note',
      );
    }
    if (ENTERPRISE_FRAMEWORKS.has(fw.id) && c.resolution === 'via-product') {
      check(
        'Pillar 2: Compliance',
        `control:${c.id}:enterprise_via_has_note`,
        Boolean(c.resolution_note && c.resolution_note.length > 10),
        'Enterprise via-product control is missing auditor scope resolution_note',
      );
    }
    // (Blueprint overlap checked on fw.hub_data above, plus regulations/*.json and capabilities/*.json below)
  }
}

// Verify crosswalk ATT&CK targets exist in imported/mitre/attack-containers.yaml and CO ocp4-cis rules map CIS-OCP
{
  const validMitre = new Set(readYaml('imported/mitre/attack-containers.yaml').map((t) => t.id));
  const mitreCw = readYaml('imported/crosswalks/cis-ocp-to-mitre-attack.yaml');
  for (let i = 0; i < mitreCw.length; i++) {
    const row = mitreCw[i];
    check(
      'Pillar 2: Crosswalks',
      `cis-ocp-to-mitre-attack[${i}]:${row.source}->${row.target}`,
      validMitre.has(row.target),
      `Crosswalk references unknown MITRE ATT&CK technique "${row.target}" absent from attack-containers.yaml`,
    );
  }
  const coRules = readYaml('imported/compliance-operator/rules.yaml');
  for (const r of coRules) {
    if ((r.profiles ?? []).includes('ocp4-cis')) {
      check(
        'Pillar 2: CO Rules',
        `co_rule:${r.name}:ocp4_cis_has_cis_ocp_controls`,
        Array.isArray(r.controls?.['CIS-OCP']) && r.controls['CIS-OCP'].length > 0,
        `Rule "${r.name}" declares profile ocp4-cis without any CIS-OCP control mapping`,
      );
    }
  }
}

// Regulations: 100% must have auditor_guidance and resolution: process
const regRegions = [...new Set(catalog.regulations.map((r) => r.region))];
for (const region of regRegions) {
  const regPage = readJson(`regulations/${region}.json`);
  for (const reg of regPage.regulations) {
    const ag = reg.auditor_guidance;
    check(
      'Pillar 2: Regulations',
      `reg:${reg.id}:auditor_guidance`,
      Boolean(
        ag &&
          ag.scope_and_isolation?.length > 20 &&
          Array.isArray(ag.what_auditors_ask) &&
          ag.what_auditors_ask.length >= 2 &&
          Array.isArray(ag.dont_say_this) &&
          ag.dont_say_this.length >= 2 &&
          Array.isArray(ag.evidence_artifacts) &&
          ag.evidence_artifacts.length >= 2,
      ),
      'Missing or incomplete auditor_guidance on regulation',
    );
    check(
      'Pillar 2: Regulations',
      `reg:${reg.id}:resolution_process`,
      reg.resolution === 'process',
      `Regulation resolution must be process (got ${reg.resolution})`,
    );
    check(
      'Pillar 2: Regulations',
      `reg:${reg.id}:focused_hubs`,
      (reg.hubs?.length ?? 0) >= 3 && (reg.hubs?.length ?? 0) <= 8,
      `Regulation maps ${reg.hubs?.length ?? 0} hubs (must stay focused between 3 and 8 defining hubs to avoid kitchen-sink pollution)`,
    );
    for (const hd of reg.hub_details ?? []) {
      const bp = hd?.compliance_blueprint;
      if (!bp) continue;
      const platIds = new Set((bp.platform_capabilities ?? []).map((x) => x.id));
      for (const a of bp.addon_capabilities ?? []) {
        check(
          'Pillar 2: Blueprint',
          `reg:${reg.id}:hub:${hd.id}:no_overlap:${a.id}`,
          !platIds.has(a.id),
          `Capability ${a.id} appears in both platform_capabilities and addon_capabilities`,
        );
      }
    }
  }
}

// Hubs: 100% must have customer_responsibility
for (const hubFile of walkYamlFiles(path.join(CONTENT_DIR, 'compliance', 'hubs'))) {
  const rel = path.relative(ROOT, hubFile);
  const hub = readYaml(rel);
  check(
    'Pillar 2: Hubs',
    rel,
    Boolean(hub.customer_responsibility && hub.customer_responsibility.length > 15),
    'Hub missing customer_responsibility',
  );
}

// ============================================================================
// PILLAR 3: Today & Pulse News + Live CSAF 2.0 VEX
// ============================================================================
const newsFiles = walkYamlFiles(path.join(CONTENT_DIR, 'pulse', 'news'));
for (const nf of newsFiles) {
  const rel = path.relative(ROOT, nf);
  const item = readYaml(rel);
  for (let i = 0; i < (item.they_will_ask ?? []).length; i++) {
    const entry = item.they_will_ask[i];
    check(
      'Pillar 3: Pulse Q&A',
      `${rel}:they_will_ask[${i}]`,
      Boolean(entry && typeof entry === 'object' && entry.ask?.length > 5 && entry.answer?.length > 15),
      'Pulse they_will_ask entry must be an { ask, answer } pair (no bare unanswered questions)',
    );
  }
}
const graphData = readJson('graph.json');
for (const vf of walkYamlFiles(path.join(IMPORTED_DIR, 'vex'))) {
  const rel = path.relative(ROOT, vf);
  const vex = readYaml(rel);
  check('Pillar 3: VEX', rel, vex.found === true && (vex.products?.length ?? 0) > 0, 'VEX snapshot has found: false or empty products');
  const rawSeen = new Set();
  const rawSeenNames = new Set();
  for (const p of vex.products ?? []) {
    const cleanName = String(p.name ?? '').trim();
    const cleanCpe = String(p.cpe ?? '').trim();
    check('Pillar 3: VEX', `${rel}:trimmed:${cleanName}`, p.name === cleanName && p.cpe === cleanCpe, `Untrimmed VEX name/cpe in ${rel}`);
    const k = `${cleanName}||${cleanCpe}`;
    check('Pillar 3: VEX', `${rel}:unique_product:${k}`, !rawSeen.has(k), `Duplicate/conflicting raw VEX verdict row for ${p.name} (${p.cpe})`);
    check('Pillar 3: VEX', `${rel}:unique_display_name:${cleanName}`, !rawSeenNames.has(cleanName), `Ambiguous duplicate VEX display name "${cleanName}" in ${rel} (disambiguate stream/version)`);
    rawSeen.add(k);
    rawSeenNames.add(cleanName);
  }
  const cveId = path.basename(vf, '.yaml');
  const compiledCvePath = path.join(DATA_DIR, 'cves', `${cveId}.json`);
  if (fs.existsSync(compiledCvePath)) {
    const compiledCve = readJson(`cves/${cveId}.json`);
    const allBuiltProds = [...(compiledCve.vex?.matched_products ?? []), ...(compiledCve.vex?.other_products ?? [])];
    const seenKeys = new Set();
    const seenNames = new Set();
    for (const p of allBuiltProds) {
      const k = `${p.name}||${p.cpe}`;
      check('Pillar 3: VEX', `cve:${cveId}:unique_product:${k}`, !seenKeys.has(k), `Duplicate/conflicting VEX verdict row for ${p.name} (${p.cpe})`);
      check('Pillar 3: VEX', `cve:${cveId}:unique_display_name:${p.name}`, !seenNames.has(p.name), `Ambiguous duplicate compiled VEX display name "${p.name}" for ${cveId}`);
      if (p.status !== 'known_not_affected') {
        check(
          'Pillar 3: VEX',
          `cve:${cveId}:no_stale_justification:${k}`,
          !p.justification,
          `Non-unaffected VEX row (${p.status}) carries stale justification "${p.justification}" for ${p.name}`,
        );
      }
      seenKeys.add(k);
      seenNames.add(p.name);
    }
    const graphVex = graphData.vex?.[cveId];
    check('Pillar 3: VEX', `graph:vex:${cveId}:present`, Boolean(graphVex && Array.isArray(graphVex.products)), `graph.json missing vex["${cveId}"].products`);
    if (graphVex?.products) {
      const gSeenNames = new Set();
      for (const gp of graphVex.products) {
        check('Pillar 3: VEX', `graph:vex:${cveId}:unique_display_name:${gp.name}`, !gSeenNames.has(gp.name), `Duplicate VEX display name "${gp.name}" in graph.json vex["${cveId}"]`);
        gSeenNames.add(gp.name);
      }
      check(
        'Pillar 3: VEX',
        `graph:vex:${cveId}:product_count_parity`,
        graphVex.products.length === allBuiltProds.length,
        `graph.json vex["${cveId}"] product count (${graphVex.products.length}) differs from cves/${cveId}.json (${allBuiltProds.length})`,
      );
    }
    const graphCve = graphData.cves?.[cveId];
    check('Pillar 3: VEX', `graph:cves:${cveId}:present`, Boolean(graphCve?.vex), `graph.json missing cves["${cveId}"].vex`);
    if (graphCve?.vex) {
      const gCveProds = [...(graphCve.vex.matched_products ?? []), ...(graphCve.vex.other_products ?? [])];
      const gcSeenNames = new Set();
      for (const gp of gCveProds) {
        check('Pillar 3: VEX', `graph:cves:${cveId}:unique_display_name:${gp.name}`, !gcSeenNames.has(gp.name), `Duplicate VEX display name "${gp.name}" in graph.json cves["${cveId}"]`);
        gcSeenNames.add(gp.name);
      }
      check(
        'Pillar 3: VEX',
        `graph:cves:${cveId}:product_count_parity`,
        gCveProds.length === allBuiltProds.length,
        `graph.json cves["${cveId}"] product count (${gCveProds.length}) differs from cves/${cveId}.json (${allBuiltProds.length})`,
      );
    }
  }
}

// ============================================================================
// PILLAR 4: Conversation Tracks & Q&As (Completeness & Anti-Contamination)
// ============================================================================
const FORBIDDEN_TRACK_PRODUCTS = {
  'ai-and-model-security': ['oadp', 'keycloak', 'openshift-virtualization', 'acm', 'rhacs', 'service-mesh'],
  'data-protection-and-confidential-computing': ['netobserv'],
  'identity-and-access': ['oadp', 'external-secrets', 'secrets-store-csi'],
  'resilience-and-recovery': ['rhacs'],
  'vulnerability-management': ['compliance-operator', 'oadp', 'rhads-ssc'],
  'multi-cluster-governance': ['oadp'],
  'software-supply-chain': ['oadp', 'openshift-ai'],
};

const trackLabRefs = new Set();
for (const trMeta of catalog.tracks) {
  const tr = readJson(`tracks/${trMeta.id}.json`);
  const rawTrack = readYaml(`content/use-cases/${trMeta.id}/_track.yaml`);
  const qSlugs = new Set(tr.questions.map((q) => q.slug));

  check('Pillar 4: Tracks', `track:${tr.id}:min_10_questions`, tr.questions.length >= 10, `Track has fewer than 10 questions (${tr.questions.length})`);
  check('Pillar 4: Tracks', `track:${tr.id}:discovery`, (tr.discovery?.length ?? 0) >= 4, 'Track has fewer than 4 discovery questions');
  check('Pillar 4: Tracks', `track:${tr.id}:objections`, (tr.objections?.length ?? 0) >= 4, 'Track has fewer than 4 objections');
  check('Pillar 4: Tracks', `track:${tr.id}:labs`, (tr.labs?.length ?? 0) >= 1, 'Track has 0 curated hands-on labs');
  for (const l of tr.labs ?? []) trackLabRefs.add(l.key);

  // 100% question_order coverage
  const qo = rawTrack.question_order ?? [];
  check(
    'Pillar 4: Tracks',
    `track:${tr.id}:question_order`,
    qo.length === qSlugs.size && new Set(qo).size === qSlugs.size && qo.every((s) => qSlugs.has(s)),
    `question_order (${qo.length}, unique ${new Set(qo).size}) does not match 100% of track questions (${qSlugs.size})`,
  );

  // Same-track discovery leads_to
  for (const d of tr.discovery ?? []) {
    for (const target of d.leads_to ?? []) {
      check(
        'Pillar 4: Tracks',
        `track:${tr.id}:discovery_leads_to:${target}`,
        target.startsWith(`${tr.id}/`) && qSlugs.has(target.slice(tr.id.length + 1)),
        `discovery.leads_to "${target}" does not target a valid question in track "${tr.id}"`,
      );
    }
  }

  // Track anti-contamination
  const forbidden = FORBIDDEN_TRACK_PRODUCTS[tr.id] ?? [];
  const trackProds = new Set(tr.questions.flatMap((q) => (q.features ?? []).map((f) => f.product)));
  for (const badProd of forbidden) {
    check(
      'Pillar 4: Anti-Contamination',
      `track:${tr.id}:no_${badProd}`,
      !trackProds.has(badProd),
      `Track "${tr.id}" is contaminated with unrelated product "${badProd}"`,
    );
  }
  if (tr.id === 'identity-and-access') {
    check(
      'Pillar 4: Anti-Contamination',
      'track:identity-and-access:no_scc_lab',
      !(tr.labs ?? []).some((l) => l.key === 'least-privilege-in-action'),
      'Identity & Access track should not list SCC-only lab least-privilege-in-action',
    );
  }

  // Q&A required pedagogical fields
  for (const q of tr.questions) {
    check('Pillar 4: Q&A', `q:${q.id}:why_they_ask`, Boolean(q.why_they_ask?.length > 10), 'Missing why_they_ask');
    check('Pillar 4: Q&A', `q:${q.id}:say_it_like_this`, Boolean(q.say_it_like_this?.length > 10), 'Missing say_it_like_this');
    check('Pillar 4: Q&A', `q:${q.id}:difficulty`, Boolean(q.difficulty), 'Missing difficulty');
    check('Pillar 4: Q&A', `q:${q.id}:variants`, (q.variants?.length ?? 0) >= 1, 'Missing variants');
  }
}

// ============================================================================
// PILLAR 5: Practice Flashcards (All 7 Decks) & Glossary
// ============================================================================
const flashcardsData = readJson('flashcards.json');
const EXPECTED_DECKS = ['fundamentals', 'compliance', 'scenario', 'glossary', 'objection', 'question', 'limit'];
for (const deck of EXPECTED_DECKS) {
  const count = flashcardsData.cards.filter((c) => c.deck === deck).length;
  check('Pillar 5: Flashcards', `deck:${deck}:non_empty`, count > 0, `Flashcard deck "${deck}" is empty`);
}
const validTrackIds = new Set(catalog.tracks.map((t) => t.id));
const validFwIds = new Set(catalog.frameworks.map((f) => f.id));
const validCapIds = new Set(walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).map((f) => path.basename(f, '.yaml')));
const glossary = readJson('glossary.json');
const validTermIds = new Set(glossary.terms.map((t) => t.id));

for (const card of flashcardsData.cards) {
  check('Pillar 5: Flashcards', `card:${card.id}:no_country_trivia`, !card.id.startsWith('comp:reg:'), 'Single-country regulation trivia card should not be generated');
  check('Pillar 5: Flashcards', `card:${card.id}:prompt_no_md`, !hasRawMarkdown(card.prompt), `Raw Markdown in flashcard prompt: ${card.prompt.slice(0, 80)}`);
  check('Pillar 5: Flashcards', `card:${card.id}:hint_no_md`, !hasRawMarkdown(card.hint), `Raw Markdown in flashcard hint: ${String(card.hint ?? '').slice(0, 80)}`);
  check('Pillar 5: Flashcards', `card:${card.id}:analogy_no_md`, !hasRawMarkdown(card.analogy), `Raw Markdown in flashcard analogy: ${String(card.analogy ?? '').slice(0, 80)}`);
  check('Pillar 5: Flashcards', `card:${card.id}:no_nested_double_quotes`, !/""/.test(`${card.prompt ?? ''} ${card.answer ?? ''} ${card.talk_track ?? ''}`), 'Flashcard contains nested double quotes ("")');
  if (card.talk_track) {
    check('Pillar 5: Flashcards', `card:${card.id}:no_self_ref_talk_track`, card.talk_track.trim() !== (card.answer ?? '').trim(), 'Flashcard talk_track duplicates answer verbatim');
  }
  check('Pillar 5: Flashcards', `card:${card.id}:non_empty_back`, Boolean(card.answer?.length > 10), 'Flashcard answer is empty/too short');
  check(
    'Pillar 5: Flashcards',
    `card:${card.id}:no_coach_prefix`,
    !/\b(Stay honest:|Be completely honest:|Be honest:|Be 100% upfront:)/i.test(card.answer ?? ''),
    `Flashcard answer contains internal coach prefix instead of customer-ready phrasing: "${String(card.answer ?? '').slice(0, 80)}"`,
  );
  if (card.id === 'comp:fw:pci-dss-4') {
    check('Pillar 5: Flashcards', 'card:comp:fw:pci-dss-4:uses_v4_profile', (card.talk_track ?? '').includes('ocp4-pci-dss-4-0'), `PCI DSS 4.0.1 flashcard must cite ocp4-pci-dss-4-0, got: ${card.talk_track}`);
  }
  if (card.route) {
    const baseRoute = card.route.split('?')[0];
    const routeOk =
      baseRoute === '/frameworks' ||
      baseRoute === '/tracks' ||
      (baseRoute.startsWith('/track/') && validTrackIds.has(baseRoute.slice('/track/'.length))) ||
      (baseRoute.startsWith('/framework/') && validFwIds.has(baseRoute.slice('/framework/'.length))) ||
      (baseRoute.startsWith('/capability/') && validCapIds.has(baseRoute.slice('/capability/'.length))) ||
      (baseRoute.startsWith('/glossary/') && validTermIds.has(baseRoute.slice('/glossary/'.length)));
    check('Pillar 5: Flashcards', `card:${card.id}:valid_route`, routeOk, `Broken flashcard route: ${card.route}`);
  }
}
for (const term of glossary.terms) {
  check('Pillar 5: Glossary', `term:${term.id}:category`, Boolean(term.category), 'Glossary term missing category');
  check('Pillar 5: Glossary', `term:${term.id}:analogy`, Boolean(term.analogy?.length > 10), 'Glossary term missing analogy');
  if (term.id === 'supply-chain-attack') {
    check('Pillar 5: Glossary', 'term:supply-chain-attack:no_inverted_alias', !(term.aliases ?? []).includes('Supply Chain Security'), 'Inverted alias on supply-chain-attack');
  }
  if (term.id === 'blast-radius') {
    check(
      'Pillar 5: Glossary',
      'term:blast-radius:no_inverted_alias',
      !(term.aliases ?? []).some((a) => ['Containment', 'Fault Isolation'].includes(a)),
      'Inverted alias on blast-radius',
    );
  }
}

// ============================================================================
// PILLAR 6: Labs, Proofs & Capabilities (100% Proof Coverage + bash -n + CLI)
// ============================================================================
const capFiles = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities'));
const demoFiles = walkYamlFiles(path.join(CONTENT_DIR, 'proof')).filter((f) => !f.endsWith('manual-rules.yaml'));
const capHasDemo = new Set();
const allDemoLabRefs = new Set();

function checkShellBlock(id, cmd) {
  if (!cmd || typeof cmd !== 'string') return;
  try {
    execFileSync('bash', ['-n'], { input: cmd, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (err) {
    check('Pillar 6: bash -n', id, false, `Shell syntax error: ${err.stderr?.toString().trim() || err.message}`);
  }
  for (const err of lintShellCli(cmd)) {
    check('Pillar 6: CLI', id, false, err);
  }
}

for (const df of demoFiles) {
  const rel = path.relative(ROOT, df);
  const demo = readYaml(rel);
  for (const cid of demo.capabilities ?? []) capHasDemo.add(cid);
  if (demo.lab) allDemoLabRefs.add(demo.lab);
  check('Pillar 6: Proofs', `${rel}:minutes`, typeof demo.minutes === 'number' && demo.minutes > 0, 'Demo missing minutes');
  if ((demo.audiences ?? []).includes('ciso')) {
    check('Pillar 6: Proofs', `${rel}:ciso_max_5_min`, typeof demo.minutes === 'number' && demo.minutes <= 5, `CISO-tagged demo exceeds first_demo_minutes (5): ${demo.minutes} min`);
  }
  check('Pillar 6: Proofs', `${rel}:if_it_fails`, (demo.if_it_fails?.length ?? 0) >= 1, 'Demo missing if_it_fails');
  if (demo.setup?.length) {
    const setupText = demo.setup.join('\n');
    if (/^(oc|kubectl|cosign|roxctl|curl|helm|podman|skopeo|openssl|cat |jq |tufcli|ec |conforma|velero|argocd|kbs-client|for |#|export |echo |sleep |[A-Z_][A-Z0-9_]*=)/m.test(setupText)) {
      checkShellBlock(`${rel}:setup`, setupText);
    }
  }
  if (demo.cleanup?.length) {
    checkShellBlock(`${rel}:cleanup`, demo.cleanup.join('\n'));
  }
  for (let i = 0; i < (demo.steps ?? []).length; i++) {
    const stepDo = demo.steps[i].do;
    // Check commands that start with CLI tools
    if (/^(oc|kubectl|cosign|roxctl|curl|helm|podman|skopeo|openssl|cat |jq |tufcli|ec |conforma|velero|argocd|kbs-client|for |#|export |echo |sleep |[A-Z_][A-Z0-9_]*=)/m.test(stepDo)) {
      checkShellBlock(`${rel}:steps[${i}].do`, stepDo);
    }
  }
}

const labsYaml = readYaml('content/learn/labs.yaml');
for (const lab of labsYaml) {
  check(
    'Pillar 6: Labs',
    `lab:${lab.key}:linked`,
    trackLabRefs.has(lab.key) || allDemoLabRefs.has(lab.key),
    `Lab "${lab.key}" is orphaned (not linked from any track or demo)`,
  );
  check(
    'Pillar 6: Labs',
    `lab:${lab.key}:no_legacy_ocp5_html_url`,
    !/openshift_container_platform\/5\.0\/html\//.test(lab.url ?? ''),
    `Lab "${lab.key}" uses legacy non-canonical OCP 5.0 /html/ URL: ${lab.url}`,
  );
  for (let i = 0; i < (lab.steps ?? []).length; i++) {
    if (lab.steps[i].command) {
      checkShellBlock(`labs.yaml:${lab.key}:steps[${i}]`, lab.steps[i].command);
    }
  }
}

const prodTierById = new Map(readJson('portfolio.json').products.map((p) => [p.id, p.tier]));
const tierRank = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
const linkedFeatureIds = new Set();
const linkedGapIds = new Set();
for (const trMeta of catalog.tracks) {
  const rawTrack = readYaml(`content/use-cases/${trMeta.id}/_track.yaml`);
  for (const g of rawTrack.gaps ?? []) linkedGapIds.add(g);
}

for (const cf of capFiles) {
  const rel = path.relative(ROOT, cf);
  const cid = path.basename(cf, '.yaml');
  const cap = readYaml(rel);
  for (const g of cap.gaps ?? []) linkedGapIds.add(g);
  check(
    'Pillar 6: Capabilities',
    `cap:${cid}:vendor_neutral_concept`,
    !VENDOR_NEUTRAL_CONCEPT_FORBIDDEN_RE.test(cap.concept ?? ''),
    `Capability "${cid}" concept field contains a Red Hat product name (must stay vendor-neutral)`,
  );
  check(
    'Pillar 6: Capabilities',
    `cap:${cid}:proof_or_not_demonstrable`,
    capHasDemo.has(cid) || Boolean(cap.not_demonstrable?.length > 10),
    `Capability "${cid}" has NEITHER a demo/walkthrough NOR not_demonstrable`,
  );
  check(
    'Pillar 6: Capabilities',
    `cap:${cid}:not_both_demo_and_not_demonstrable`,
    !(capHasDemo.has(cid) && Boolean(cap.not_demonstrable)),
    `Capability "${cid}" has BOTH a linked demo AND not_demonstrable`,
  );
  // Feature tier order & delivery_mode <-> feature-tier consistency
  let maxRank = -1;
  let hasPlatformFeature = false;
  let hasAddonFeature = false;
  for (const fid of cap.features ?? []) {
    linkedFeatureIds.add(fid);
    const pid = fid.split('/')[0];
    const t = prodTierById.get(pid);
    const r = tierRank[t] ?? 9;
    if (r === 0 || r === 1) hasPlatformFeature = true;
    if (r === 2) hasAddonFeature = true;
    check(
      'Pillar 6: Capabilities',
      `cap:${cid}:feature_tier_order:${fid}`,
      r >= maxRank,
      `Feature "${fid}" (tier ${t}) appears after a higher-tier feature in ${rel}`,
    );
    maxRank = Math.max(maxRank, r);
  }
  if (cap.delivery_mode === 'process') {
    check('Pillar 6: Capabilities', `cap:${cid}:process_no_features`, (cap.features ?? []).length === 0, 'delivery_mode: process capability should not map product features');
    check('Pillar 6: Capabilities', `cap:${cid}:process_no_products_layer`, !cap.solution_layers?.products, 'delivery_mode: process capability defines unbacked solution_layers.products');
  }
  if (cap.delivery_mode === 'architecture' && !hasAddonFeature) {
    check('Pillar 6: Capabilities', `cap:${cid}:arch_no_unbacked_products_layer`, !cap.solution_layers?.products, 'delivery_mode: architecture capability defines solution_layers.products with no add-on feature mapped');
  }
  if (cap.delivery_mode === 'platform') {
    check('Pillar 6: Capabilities', `cap:${cid}:platform_has_no_addon_feature`, !hasAddonFeature, 'delivery_mode: platform capability maps an add-on feature (use hybrid or product)');
    check('Pillar 6: Capabilities', `cap:${cid}:platform_no_unbacked_products_layer`, !cap.solution_layers?.products, 'delivery_mode: platform capability defines solution_layers.products with no add-on feature mapped');
  }
  if (cap.delivery_mode === 'product') {
    check('Pillar 6: Capabilities', `cap:${cid}:product_has_addon_feature`, hasAddonFeature, 'delivery_mode: product capability has 0 add-on features mapped');
  }
  if (cap.delivery_mode === 'hybrid') {
    check('Pillar 6: Capabilities', `cap:${cid}:hybrid_has_both_tiers`, hasPlatformFeature && hasAddonFeature, 'delivery_mode: hybrid capability must map both platform/included-operator and add-on features');
  }
  for (const h of cap.hubs ?? []) {
    check(
      'Pillar 6: Capabilities',
      `cap:${cid}:hub:${h.hub}:partial`,
      h.coverage === 'partial' && /^Covered:.*Still needed:/s.test(h.coverage_note ?? ''),
      'Capability hub mapping must use coverage: partial and "Covered: ... Still needed: ..." coverage_note',
    );
  }
  const capPage = readJson(`capabilities/${cid}.json`);
  for (const hd of capPage.hub_details ?? []) {
    const bp = hd?.compliance_blueprint;
    if (!bp) continue;
    const platIds = new Set((bp.platform_capabilities ?? []).map((x) => x.id));
    for (const a of bp.addon_capabilities ?? []) {
      check(
        'Pillar 2: Blueprint',
        `cap:${cid}:hub:${hd.id}:no_overlap:${a.id}`,
        !platIds.has(a.id),
        `Capability ${a.id} appears in both platform_capabilities and addon_capabilities`,
      );
    }
  }
}

// Zero orphan features & zero orphan gaps
for (const ff of walkYamlFiles(path.join(CONTENT_DIR, 'portfolio')).filter((f) => f.includes(`${path.sep}features${path.sep}`))) {
  const parts = path.relative(path.join(CONTENT_DIR, 'portfolio'), ff).split(path.sep);
  const fid = `${parts[0]}/${path.basename(parts[2], '.yaml')}`;
  check('Pillar 6: Features', `feature:${fid}:non_orphan`, linkedFeatureIds.has(fid), `Orphan feature "${fid}" is not linked by any capability`);
}
for (const gf of walkYamlFiles(path.join(CONTENT_DIR, 'gaps'))) {
  const gid = path.basename(gf, '.yaml');
  check('Pillar 6: Gaps', `gap:${gid}:non_orphan`, linkedGapIds.has(gid), `Orphan gap "${gid}" is not linked by any capability or track`);
}

// ============================================================================
// PILLAR 7: Portfolio, Releases, Topics, Search Quality & Build/UI Hygiene
// ============================================================================
const PRODUCT_MENTION_ALIASES = {
  rhacs: ['rhacs', 'acs', 'advanced cluster security', 'stackrox'],
  acm: ['rhacm', 'acm', 'advanced cluster management'],
  tas: ['rhtas', 'trusted artifact signer', 'sigstore', 'cosign', 'rekor', 'fulcio'],
  tpa: ['rhtpa', 'trusted profile analyzer', 'trustify'],
  ztwim: ['ztwim', 'spiffe', 'spire', 'zero trust workload identity'],
  'sandboxed-containers': ['sandboxed containers?', 'kata', 'peer pods?', 'confidential containers?', 'confidential gpus?', 'coco', 'agent sandbox'],
  'connectivity-link': ['connectivity link', 'rhcl', 'kuadrant', 'mcp gateway'],
  oadp: ['oadp', 'velero'],
  'compliance-operator': ['compliance operator'],
  'file-integrity-operator': ['file integrity', 'aide'],
  'security-profiles-operator': ['security profiles operator', 'seccomp', 'selinuxprofile'],
  'external-secrets': ['external secrets', 'eso'],
  'secrets-store-csi': ['secrets store csi', 'csi driver'],
  'cert-manager': ['cert-manager'],
  'service-mesh': ['service mesh', 'istio', 'mtls'],
  netobserv: ['netobserv', 'network observability'],
  'openshift-logging': ['openshift logging', 'clusterlogforwarder', 'vector'],
  'openshift-ai': ['openshift ai', 'rhoai', 'trustyai', 'nemo guardrails?', 'openshell', 'model registry', 'kubeflow'],
  'openshift-virtualization': ['virtualization', 'kubevirt'],
  'openshift-pipelines': ['openshift pipelines', 'tekton'],
  gitops: ['gitops', 'argo cd', 'argocd'],
  keycloak: ['keycloak', 'rhbk'],
  rhcs: ['certificate system', 'rhcs'],
  rhda: ['dependency analytics', 'rhda'],
  rhdh: ['developer hub', 'rhdh'],
  'rhads-ssc': ['rhads', 'software supply chain', 'konflux', 'renovate'],
  conforma: ['conforma'],
  lightwell: ['lightwell'],
  'trusted-libraries': ['trusted libraries'],
  'hardened-images': ['hardened images'],
  lightspeed: ['lightspeed'],
  trustee: ['trustee', 'attestation', 'kbs'],
  quay: ['quay', 'clair'],
};

const portfolio = readJson('portfolio.json');
for (const prod of portfolio.products) {
  check(
    'Pillar 7: Portfolio',
    `product:${prod.id}:openshift_only`,
    !['rhel', 'ansible', 'aap'].includes(prod.id),
    `Out-of-scope standalone product "${prod.id}" found in portfolio`,
  );
  const pPage = readJson(`products/${prod.id}.json`);
  check('Pillar 7: Portfolio', `product:${prod.id}:features`, (pPage.features?.length ?? 0) >= 1, 'Product has 0 features');
  check('Pillar 7: Portfolio', `product:${prod.id}:capabilities`, (pPage.capabilities?.length ?? 0) >= 1, 'Product has 0 capabilities');
  check('Pillar 7: Portfolio', `product:${prod.id}:questions`, (pPage.questions?.length ?? 0) >= 1, 'Product has 0 linked questions');
  if (Array.isArray(pPage.tracks) && pPage.tracks.length > 1) {
    let tracksSorted = true;
    for (let i = 1; i < pPage.tracks.length; i++) {
      if ((pPage.tracks[i].question_count ?? 0) > (pPage.tracks[i - 1].question_count ?? 0)) {
        tracksSorted = false;
        break;
      }
    }
    check('Pillar 7: Portfolio', `product:${prod.id}:tracks_relevance_order`, tracksSorted, 'Product tracks are not ordered by question_count descending');
  }
  if (prod.id !== 'ocp' && PRODUCT_MENTION_ALIASES[prod.id]) {
    const patterns = PRODUCT_MENTION_ALIASES[prod.id].map((t) => new RegExp(`(?:^|[^a-z0-9])${t}(?:$|[^a-z0-9])`, 'i'));
    for (const pq of pPage.questions ?? []) {
      const blob = `${pq.text ?? ''} ${pq.answer ?? ''}`;
      check(
        'Pillar 7: Product-Question Alignment',
        `product:${prod.id}:q:${pq.id}:no_phantom_leak`,
        patterns.some((re) => re.test(blob)),
        `Question "${pq.id}" leaked onto product "${prod.id}" without mentioning it in text or answer`,
      );
    }
  }
  if (prod.id === 'openshift-virtualization') {
    check(
      'Pillar 7: Portfolio',
      'product:openshift-virtualization:docs_not_pdf_index',
      !pPage.docs.includes('download_pdf-'),
      'OpenShift Virtualization docs link points to generic OCP PDF index',
    );
  }
  if (prod.id === 'rhacs') {
    const aiQs = (pPage.questions ?? []).filter((q) => q.track === 'ai-and-model-security' || q.id === 'software-supply-chain/sign-ai-models-too');
    check(
      'Pillar 7: Portfolio',
      'product:rhacs:no_ai_model_questions',
      aiQs.length === 0,
      `RHACS product page leaked AI model questions: ${aiQs.map((q) => q.id).join(', ')}`,
    );
  }
  if (prod.id === 'ocp') {
    const etcdFeat = pPage.features.find((f) => f.id === 'ocp/etcd-backup-restore');
    check(
      'Pillar 7: Portfolio',
      'feature:ocp/etcd-backup-restore:not_oadp',
      Boolean(etcdFeat && !etcdFeat.docs_url.includes('oadp')),
      `ocp/etcd-backup-restore docs_url incorrectly points to OADP: ${etcdFeat?.docs_url}`,
    );
  }
  if (prod.id === 'lightspeed') {
    check(
      'Pillar 7: Portfolio',
      `product:${prod.id}:tech_preview_in_summary`,
      /Technology Preview/i.test(pPage.summary ?? ''),
      `Product "${prod.id}" summary must surface Technology Preview scope explicitly`,
    );
  }
  check(
    'Pillar 7: Portfolio',
    `product:${prod.id}:no_legacy_5_0_html_url`,
    !/\/5\.0\/html\//.test(pPage.docs ?? '') && (pPage.features ?? []).every((f) => !/\/5\.0\/html\//.test(f.docs_url ?? '')),
    `Product "${prod.id}" or one of its features uses a legacy /5.0/html/ URL instead of Red Hat Docs 2.0`,
  );
  for (const feat of pPage.features ?? []) {
    check(
      'Pillar 7: Portfolio',
      `feature:${feat.id}:no_duplicate_preview_in_name`,
      !/\((?:Technology|Tech|Developer|Dev)\s+Preview\)/i.test(feat.name ?? ''),
      `Feature "${feat.id}" hardcodes Preview label in name "${feat.name}" (UI already renders MaturityLabel from maturity)`,
    );
  }
  for (let ei = 0; ei < (pPage.evidence ?? []).length; ei++) {
    const ev = pPage.evidence[ei];
    const hasMd = /\*\*[^*\n]+\*\*|`[^`\n]+`/.test(`${ev.claim ?? ''} ${ev.quote ?? ''}`);
    check(
      'Pillar 7: Evidence Grounding',
      `product:${prod.id}:evidence[${ei}]:plain_text`,
      !hasMd,
      `Compiled evidence entry ${ei} on product "${prod.id}" leaks raw Markdown (**bold** or \`code\`) into plain-text UI`,
    );
  }
}

// Permanent regression guards imported from scripts/lib/audit-guards.mjs (unit-tested in scripts/test.mjs)
for (const cf of walkYamlFiles(CONTENT_DIR)) {
  const rel = path.relative(ROOT, cf);
  const raw = fs.readFileSync(cf, 'utf8');
  for (const rule of FORBIDDEN_CONTENT_PHRASES) {
    check('Pillar 7: Regression Guards', `${rel}:${rule.id}`, !rule.re.test(raw), rule.msg);
  }
}

// Status promotion gate:
// - Tier-1 portfolio features marked status: reviewed MUST have a bound upstream quote in docs/evidence-map.yaml
// - Tier-2 compliance files (trust_tier: tier2_external_reference) MUST remain status: draft
// - Tier-3 unrehearsed demos (content/proof/*/*.yaml without rehearsed:) MUST remain status: draft
const evidenceMapPath = path.join(ROOT, 'docs', 'evidence-map.yaml');
const evidenceMapData = fs.existsSync(evidenceMapPath) ? readYaml('docs/evidence-map.yaml') : null;
for (const ff of walkYamlFiles(path.join(CONTENT_DIR, 'portfolio'))) {
  if (!ff.includes(`${path.sep}features${path.sep}`)) continue;
  const rel = path.relative(ROOT, ff);
  const feat = readYaml(rel);
  if (feat?.status === 'reviewed') {
    const parts = rel.split(path.sep);
    const fid = `${parts[2]}/${path.basename(parts[4], '.yaml')}`;
    const entries = evidenceMapData?.features?.[fid];
    check(
      'Pillar 7: Evidence Grounding',
      `reviewed_feature:${fid}`,
      Array.isArray(entries) && entries.length > 0 && entries.every((e) => Boolean(e.doc && e.quote)),
      `Feature "${fid}" is marked status: reviewed without a verbatim .docs-cache/ quote in docs/evidence-map.yaml`,
    );
  }
}
for (const fwDir of fs.readdirSync(path.join(CONTENT_DIR, 'compliance', 'frameworks'))) {
  const fwPath = path.join(CONTENT_DIR, 'compliance', 'frameworks', fwDir, '_framework.yaml');
  if (!fs.existsSync(fwPath)) continue;
  const fwYaml = readYaml(path.relative(ROOT, fwPath));
  const fwBuilt = readJson(`controls/${fwDir}.json`);
  if (fwBuilt?.trust_tier === 'tier2_external_reference') {
    check(
      'Pillar 7: Evidence Grounding',
      `tier2_framework_draft:${fwDir}`,
      fwYaml?.status === 'draft',
      `Tier-2 compliance framework "${fwDir}" (trust_tier: tier2_external_reference) must remain status: draft until official PDF is cached & verbatim-verified`,
    );
  }
}
for (const regFile of walkYamlFiles(path.join(CONTENT_DIR, 'compliance', 'regulations'))) {
  const rel = path.relative(ROOT, regFile);
  const parts = rel.split(path.sep);
  const region = parts[3];
  const regId = `${region}/${path.basename(parts[4], '.yaml')}`;
  const regYaml = readYaml(rel);
  const regBuiltDoc = readJson(`regulations/${region}.json`);
  const regBuilt = (regBuiltDoc?.regulations ?? []).find((r) => r.id === regId);
  if (regBuilt?.trust_tier === 'tier2_external_reference') {
    check(
      'Pillar 7: Evidence Grounding',
      `tier2_regulation_draft:${regId}`,
      regYaml?.status === 'draft',
      `Tier-2 compliance regulation "${regId}" (trust_tier: tier2_external_reference) must remain status: draft until official PDF is cached & verbatim-verified`,
    );
  }
}
for (const proofFile of walkYamlFiles(path.join(CONTENT_DIR, 'proof'))) {
  const rel = path.relative(ROOT, proofFile);
  if (rel.split(path.sep).length < 4 || path.basename(proofFile) === 'manual-rules.yaml') continue;
  const demoYaml = readYaml(rel);
  if (demoYaml && !Array.isArray(demoYaml) && !demoYaml.rehearsed) {
    check(
      'Pillar 7: Evidence Grounding',
      `tier3_unrehearsed_demo_draft:${rel}`,
      demoYaml.status === 'draft',
      `Tier-3 unrehearsed walkthrough "${rel}" (missing rehearsed: date) must remain status: draft`,
    );
  }
}

// AI-security capabilities & model-provenance must map strictly to ai-governance so AI products never bleed into non-AI regulations or frameworks
const AI_CAP_FILES = [
  ...walkYamlFiles(path.join(CONTENT_DIR, 'capabilities', 'ai-security')),
  path.join(CONTENT_DIR, 'capabilities', 'supply-chain', 'model-provenance.yaml'),
];
for (const af of AI_CAP_FILES) {
  const rel = path.relative(ROOT, af);
  const cap = readYaml(rel);
  const badHubs = (cap.hubs ?? []).map((h) => h.hub).filter((h) => h !== 'ai-governance');
  check(
    'Pillar 7: Blueprint Anti-Contamination',
    `${rel}:ai_governance_only`,
    badHubs.length === 0,
    `AI capability "${rel}" maps to non-AI hub(s) [${badHubs.join(', ')}], causing AI features to bleed into non-AI regulation/framework blueprints`,
  );
}
// Compiled non-AI regulations must have zero openshift-ai or connectivity-link features in hub blueprints
for (const region of [...new Set(catalog.regulations.map((r) => r.region))]) {
  const regBundle = readJson(`regulations/${region}.json`);
  for (const reg of regBundle.regulations ?? []) {
    if (reg.id === 'eu/eu-ai-act') continue;
    const aiFeats = [];
    for (const hd of reg.hub_details ?? []) {
      const bp = hd.compliance_blueprint ?? {};
      for (const cap of [...(bp.platform_capabilities ?? []), ...(bp.addon_capabilities ?? [])]) {
        for (const f of cap.features ?? []) {
          const pid = f.product_id ?? f.product;
          if (pid === 'openshift-ai' || pid === 'connectivity-link') {
            aiFeats.push(`${hd.id}:${f.id}`);
          }
        }
      }
    }
    check(
      'Pillar 7: Blueprint Anti-Contamination',
      `regulation:${reg.id}:no_ai_product_bleed`,
      aiFeats.length === 0,
      `Non-AI regulation "${reg.id}" blueprint leaked AI features: ${aiFeats.join(', ')}`,
    );
  }
}

// Compliance Operator ocp4-moderate -> ocp4-high inheritance & CIS 5.2.8 allowed-capabilities check
const coRulesAll = readYaml('imported/compliance-operator/rules.yaml');
for (const r of coRulesAll) {
  if (Array.isArray(r.profiles) && r.profiles.includes('ocp4-moderate')) {
    check(
      'Pillar 7: Compliance Operator Rules',
      `rule:${r.name}:ocp4_high_inheritance`,
      r.profiles.includes('ocp4-high'),
      `Rule "${r.name}" includes ocp4-moderate but omits inherited ocp4-high profile`,
    );
  }
}
const dropCapRule = coRulesAll.find((r) => r.name === 'ocp4-scc-drop-container-capabilities');
const allowCapRule = coRulesAll.find((r) => r.name === 'ocp4-scc-limit-container-allowed-capabilities');
check(
  'Pillar 7: Compliance Operator Rules',
  'rule:cis_5_2_8_allowed_capabilities_mapping',
  Boolean(allowCapRule?.controls?.['CIS-OCP']?.includes('5.2.8')) && !(dropCapRule?.controls?.['CIS-OCP'] ?? []).includes('5.2.8'),
  'CIS-OCP 5.2.8 must map to ocp4-scc-limit-container-allowed-capabilities, not ocp4-scc-drop-container-capabilities',
);

// Releases.yaml: single status: current at index 0 & zero banned absolute "guarantees"
for (const rf of walkYamlFiles(path.join(CONTENT_DIR, 'portfolio')).filter((f) => f.endsWith('releases.yaml'))) {
  const rel = path.relative(ROOT, rf);
  const rawRel = fs.readFileSync(rf, 'utf8');
  const rData = readYaml(rel);
  const currents = (rData.releases ?? []).filter((r) => r.status === 'current');
  check('Pillar 7: Releases', `${rel}:single_current`, currents.length === 1 && rData.releases[0].status === 'current', 'releases.yaml must have exactly 1 status: current at index 0');
  check('Pillar 7: Releases', `${rel}:no_guarantees_overclaim`, !/\bguarantees\b/i.test(rawRel), 'releases.yaml uses banned absolute word "guarantees"');
}

// Imported docs must not contain corrupted attribute substitutions, raw AsciiDoc artifacts, or RedHat typos
for (const docFile of walkYamlFiles(path.join(IMPORTED_DIR, 'docs')).filter((f) => !f.endsWith('_sources.yaml'))) {
  const rel = path.relative(ROOT, docFile);
  const raw = fs.readFileSync(docFile, 'utf8');
  check(
    'Pillar 7: Imported Docs',
    `${rel}:no_corrupted_text`,
    !/About policies in OpenShift|\bRedHat\b|your OpenShift instance|from the ,|within the ,|On , the central-ocp|Before installing the ,|Release notes for -specific|\boverrided\b|\bCompliancy\b|\bfor by using\b|\bof alongside\b|Support for on |stand-alone known|\bin the documentation\b|OpenShift Scanner V4|version 3\.63, OpenShift|OpenShift 4\.9, the Operator|installing OpenShift for|Managing RBAC in OpenShift|Integrating OpenShift using|Updating to 1\.17|requires 4\.20\.1|From Red Hat Advanced Cluster Management,|Log in to your Red Hat Advanced Cluster Management\.|Managergit|[^.]\.\.(?!\.)/.test(raw),
    'Corrupted harvested doc attribute substitution or typo detected',
  );
  const topics = readYaml(rel);
  if (Array.isArray(topics)) {
    for (const t of topics) {
      const fields = [
        ['title', t.title],
        ['summary', t.summary],
        ...(t.headings ?? []).map((h, i) => [`headings[${i}]`, h]),
      ];
      for (const [fName, val] of fields) {
        if (typeof val !== 'string') continue;
        check(
          'Pillar 7: Imported Docs',
          `${rel}:${t.id}:${fName}:trimmed`,
          val === val.trim(),
          `Untrimmed leading/trailing whitespace in ${t.id}.${fName}: "${val.slice(-40)}"`,
        );
        check(
          'Pillar 7: Imported Docs',
          `${rel}:${t.id}:${fName}:clean_adoc`,
          val.length >= 3 &&
            /[a-zA-Z0-9]/.test(val) &&
            !/\s+\.|^\.\s|^\.[A-Z]|^-\s|^\| |\s\|\s|::(?:\s|$)|<<[^>]+>>|\b(?:kbd|btn|menu|pass|image|icon|footnote):|\{[a-zA-Z0-9_-]+\}|\b(?:Configure|Remove|Update) the$|^Integrate with governance$|\bUpdate Gatekeeper and the$|^gathers all defined|^availability on AWS bare metal$/.test(val),
          `Raw AsciiDoc artifact or truncated attribute in ${t.id}.${fName}: "${val.slice(0, 80)}"`,
        );
        if (fName.startsWith('headings[')) {
          check(
            'Pillar 7: Imported Docs',
            `${rel}:${t.id}:${fName}:not_body_sentence`,
            !/:$/.test(val) && !/^Do not modify the default SCCs\./.test(val),
            `Admonition/example body sentence leaked into ${t.id}.${fName}: "${val.slice(0, 80)}"`,
          );
        }
      }
    }
  }
}

// Zero doubled "Read this if: Read this ..." in compiled resources
const resourcesPage = readJson('resources.json');
for (const r of resourcesPage.resources ?? []) {
  check(
    'Pillar 7: Resources',
    `resource:${r.id}:no_doubled_read_this_if`,
    !/^read this\b/i.test((r.read_this_if ?? '').trim()),
    `Resource "${r.id}" read_this_if starts with "Read this..." (UI already prefixes "Read this if:")`,
  );
}

// Zero hollow topics
for (const tMeta of catalog.topics) {
  const tPage = readJson(`topics/${tMeta.id}.json`);
  check('Pillar 7: Topics', `topic:${tMeta.id}:non_hollow`, (tPage.questions?.length ?? 0) >= 1 && (tPage.capabilities?.length ?? 0) >= 1, 'Topic is hollow (0 questions or 0 capabilities)');
}

// Compiled data size < 30 MB
let totalBytes = 0;
function sumDir(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) sumDir(p);
    else totalBytes += fs.statSync(p).size;
  }
}
sumDir(DATA_DIR);
check('Pillar 7: Build', 'data_size_under_30mb', totalBytes < 30 * 1024 * 1024, `site/public/data is ${(totalBytes / 1024 / 1024).toFixed(2)} MB (limit 30 MB)`);

// RSS feed must emit site URLs (never raw github.com repo links) and valid RSS 2.0 non-permalink guids
const rssPath = path.join(DATA_DIR, 'rss.xml');
if (fs.existsSync(rssPath)) {
  const rssText = fs.readFileSync(rssPath, 'utf8');
  check('Pillar 7: Build', 'rss_no_github_repo_links', !/<link>https?:\/\/github\.com\/[^<]+#\/news\//.test(rssText), 'rss.xml emits broken github.com repository URLs instead of hosted SPA URLs');
  check('Pillar 7: Build', 'rss_valid_guid_attr', !/<guid>[^<]+<\/guid>/.test(rssText), 'rss.xml emits non-URL <guid> without isPermaLink="false"');
}

// Zero owner references anywhere in UI source (excluding generated schema types)
function walkTsFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkTsFiles(p));
    else if (/\.(ts|tsx)$/.test(ent.name) && !p.endsWith(`${path.sep}types${path.sep}generated.ts`)) out.push(p);
  }
  return out;
}
for (const uiFile of walkTsFiles(path.join(ROOT, 'site', 'src'))) {
  const rel = path.relative(ROOT, uiFile);
  const src = fs.readFileSync(uiFile, 'utf8');
  check('Pillar 7: UI', `${rel}:no_owner_in_ui`, !/\bowner\b/.test(src), `UI source file "${rel}" references "owner"`);
}

// Golden MiniSearch ranking assertions (exact SearchPage.tsx tokenizer + boost)
const rawIdx = readJson('search-index.json');
const searchIdx = MiniSearch.loadJSON(JSON.stringify(rawIdx), {
  fields: ['title', 'aliases', 'tags', 'text'],
  storeFields: [
    'title',
    'type',
    'route',
    'official_url',
    'segments',
    'text',
    'exact_aliases',
    'tier',
    'products',
    'env_needs',
    'addon_only',
    'citations',
  ],
  tokenize: (text) =>
    text
      .toLowerCase()
      .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)|(?<![a-z0-9])\.|\.(?![a-z0-9])/)
      .filter(Boolean),
});
const isExactProductMatch = (id, title, qNorm, exactAliases) => {
  if (!qNorm || !id.startsWith('product:')) return false;
  const prodId = id.slice('product:'.length).toLowerCase();
  if (qNorm === prodId) return true;
  if (title.toLowerCase() === qNorm) return true;
  const strippedTitle = title.replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase();
  if (strippedTitle && strippedTitle === qNorm) return true;
  if (exactAliases && String(exactAliases).split('|').some((a) => a.trim().toLowerCase() === qNorm)) return true;
  const shortMatch = /\(([^)]+)\)\s*$/.exec(title);
  if (!shortMatch) return false;
  const prodShort = shortMatch[1].trim().toLowerCase();
  if (qNorm === prodShort) return true;
  if (/^rh[a-z]{2,}$/.test(prodShort) && qNorm === prodShort.slice(2)) return true;
  return false;
};
const SEARCH_STOP_WORDS = new Set([
  'how', 'hows', 'do', 'does', 'did', 'dont', 'doesnt', 'didnt', 'we', 'i', 'you', 'our',
  'can', 'cant', 'could', 'couldnt', 'should', 'shouldnt', 'would', 'wouldnt', 'wont',
  'is', 'isnt', 'are', 'arent', 'was', 'were', 'be', 'to', 'in', 'on', 'for', 'of', 'the', 'a', 'an',
  'with', 'by', 'from', 'at', 'about', 'that', 'thats', 'this', 'it', 'its', 'my',
  'what', 'whats', 'why', 'whys', 'when', 'whens', 'where', 'wheres', 'who', 'whos',
  'if', 'and', 'or', 'include', 'includes', 'have', 'havent', 'has', 'hasnt', 'get', 'need', 'still', 'handle',
  'comply', 'meet', 'pass', 'satisfy',
]);
const SEARCH_CONTROL_PREFIX_WORDS = new Set([
  'req', 'reqs', 'requirement', 'requirements', 'section', 'sections', 'clause', 'clauses', 'safeguard', 'safeguards', 'rule', 'rules', 'control',
]);
const SEARCH_COMPLIANCE_GLUE_WORDS = new Set([
  'help', 'helps', 'support', 'supports', 'address', 'addresses', 'cover', 'covers',
]);
const searchProductNames = new Set();
const searchCompNames = new Set();
const searchProductAliasToId = new Map();
const searchCoreProductNames = new Set();
const searchIndexedProductVersions = new Map();
const rawDocIds = rawIdx.documentIds ?? {};
const addSearchCompAlias = (val) => {
  const clean = val.trim().toLowerCase();
  if (clean.length < 3 || /^\d/.test(clean)) return;
  searchCompNames.add(clean);
  const noStops = clean
    .replace(/\b(?:for|of|the|and|in|on|to|with)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (noStops.length >= 3 && !/^\d/.test(noStops)) searchCompNames.add(noStops);
};
for (const [k, doc] of Object.entries(rawIdx.storedFields ?? {})) {
  const id = rawDocIds[k] ?? '';
  if (id.startsWith('release:')) {
    const [, relProd, relVer] = id.split(':');
    if (relProd && relVer) {
      if (!searchIndexedProductVersions.has(relProd)) searchIndexedProductVersions.set(relProd, new Set());
      const verLower = relVer.toLowerCase();
      searchIndexedProductVersions.get(relProd).add(verLower);
      if (/^\d+\.0$/.test(verLower)) searchIndexedProductVersions.get(relProd).add(verLower.slice(0, -2));
    }
    continue;
  }
  if (doc?.type === 'framework' || doc?.type === 'regulation') {
    for (const a of String(doc.exact_aliases ?? '').split('|')) addSearchCompAlias(a);
    const titleRaw = String(doc.title ?? '').trim();
    if (titleRaw.length >= 3) {
      addSearchCompAlias(titleRaw);
      addSearchCompAlias(titleRaw.replace(/\s*\([^)]*\)\s*$/, '').trim());
      const beforeParen = titleRaw.split('(')[0].trim();
      if (beforeParen.length >= 3) addSearchCompAlias(beforeParen);
    }
    continue;
  }
  if (doc?.type !== 'product' || !id.startsWith('product:')) continue;
  const prodId = id.slice('product:'.length);
  const isCore = doc.tier === 'core-platform';
  const addAlias = (val) => {
    const clean = val.trim().toLowerCase();
    if (clean.length < 3) return;
    searchProductNames.add(clean);
    if (!searchProductAliasToId.has(clean)) searchProductAliasToId.set(clean, prodId);
    if (isCore) searchCoreProductNames.add(clean);
  };
  for (const a of String(doc.exact_aliases ?? '').split('|')) addAlias(a);
  const titleRaw = String(doc.title ?? '').trim();
  if (titleRaw.length >= 3) addAlias(titleRaw);
  const titleClean = titleRaw.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (titleClean.length >= 3) addAlias(titleClean);
  const titleParen = titleRaw.match(/\(([^)]+)\)\s*$/);
  if (titleParen?.[1] && titleParen[1].trim().length >= 3) addAlias(titleParen[1]);
  const addProdVer = (ver) => {
    const verLower = ver.trim().toLowerCase();
    if (!verLower) return;
    if (!searchIndexedProductVersions.has(prodId)) searchIndexedProductVersions.set(prodId, new Set());
    searchIndexedProductVersions.get(prodId).add(verLower);
    if (/^\d+\.0$/.test(verLower)) searchIndexedProductVersions.get(prodId).add(verLower.slice(0, -2));
  };
  for (const kv of String(doc.known_versions ?? '').split('|')) addProdVer(kv);
  const urlVer = String(doc.official_url ?? '').match(/\/(\d+\.\d+)\/?$/);
  if (urlVer) addProdVer(urlVer[1]);
}
const searchProductPattern =
  searchProductNames.size > 0
    ? [...searchProductNames]
        .sort((a, b) => b.length - a.length)
        .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|')
    : '';
const searchPrereleaseSuffix = `-(?:rc|alpha|beta|pre|preview|dev|ec|ea|ga|sp|patch|nightly|canary|snapshot)[a-z0-9.-]*`;
const searchVerTok = `(?:(?:version|release|ver\\.?)\\s*[:=-]?\\s*)?(?:v\\.?\\s*[:=-]?\\s*)?(?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?|\\d+)`;
const searchVerSep = `(?:\\s*(?:[,;/:+~|&=–—-]|->|=>|→|\\.\\.)\\s*|\\s+(?:and|or|vs\\.?|versus|to|from)\\s+|\\s+)`;
const searchVerList = `${searchVerTok}(?:${searchVerSep}${searchVerTok})*`;
const searchPreWrap = `(?:(?:[\\s_-]+|\\s*(?:[:/,;=]|->|=>|→)\\s*)(?:(?:version|release|ver\\.?|v\\.?)(?:\\s*[:=-]?\\s*))?)?[\\s_:=,-]*`;
const searchProductVersionRe = searchProductPattern
  ? new RegExp(
      `(?<![a-z0-9-])(${searchProductPattern})["')\\]}]?` +
        `(?:${searchPreWrap}\\(\\s*(${searchVerList})\\s*\\)(?![a-z0-9_])|` +
        `${searchPreWrap}\\[\\s*(${searchVerList})\\s*\\](?![a-z0-9_])|` +
        `${searchPreWrap}\\{\\s*(${searchVerList})\\s*\\}(?![a-z0-9_])|` +
        `${searchPreWrap}"\\s*(${searchVerList})\\s*"(?![a-z0-9_])|` +
        `${searchPreWrap}'\\s*(${searchVerList})\\s*'(?![a-z0-9_])|` +
        `(?:[\\s_-]+|\\s*(?:[:/,;+~|&=–—]|->|=>|→|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?((?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?(?![a-z0-9_]|\\.[a-z0-9])|(?:\\d{1,2}|(?:19|20)\\d{2})(?=-v?\\.?\\d+(?:\\.\\d+)?(?![a-z0-9_.-]))|\\d{3,}(?=-v?\\.?\\d+\\.\\d+(?![a-z0-9_.-]))|\\d+(?![a-z0-9_]|\\.[a-z0-9]|-\\d))))`,
      'gi',
    )
  : null;
const searchProductVersionDecimalConjRe = searchProductPattern
  ? new RegExp(
      `(?<![a-z0-9-])(${searchProductPattern})["')\\]}]?(?:\\s+(?:(?:upgrade|upgrading|migrate|migrating|update|updating)(?:\\s+(?:to|from))?|(?:to|from))\\s+|\\s+(?:and|or|vs\\.?|versus)\\s+|\\s*(?:->|=>|→|–|—|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?(\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?)["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9])`,
      'gi',
    )
  : null;
const searchProductVersionConjRe = searchProductPattern
  ? new RegExp(
      `(?<![a-z0-9-])(${searchProductPattern})["')\\]}]?(?:\\s+(?:(?:upgrade|upgrading|migrate|migrating|update|updating)(?:\\s+(?:to|from))?|(?:to|from))\\s+|\\s+(?:and|or|vs\\.?|versus)\\s+|\\s*(?:->|=>|→|–|—|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?((?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?(?![a-z0-9_]|\\.[a-z0-9])|\\d+(?![a-z0-9_]|\\.[a-z0-9]|-\\d)))["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9])`,
      'gi',
    )
  : null;
const searchLeadingProductVersionRe = searchProductPattern
  ? new RegExp(
      `(^|\\b(?:in|to|for|on|of|from|about|upgrade|upgrading|migrate|migrating|update|updating|install|installing|new|version|release|ver\\.?)\\s+)(?:(?:from\\s+)?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?(\\d+(?:\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?)?)["')\\]}]?\\s*(?:\\b(?:to|and|or|vs\\.?|versus)\\b|->|=>|→|–|—|-|\\.\\.)\\s*)?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:(\\d{3,})-)?(?:v\\.?[\\s:=-]*)?(\\d+(?:\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${searchPrereleaseSuffix})?)?)["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9]|-\\d)(?:[\\s_-]+|\\s*(?:[:/,;+~|&=–—]|->|=>|→)\\s*)["'(\\[{]?(${searchProductPattern})(?![a-z0-9-])`,
      'gi',
    )
  : null;
const searchProductNameRe = searchProductPattern
  ? new RegExp(`(?<![a-z0-9-])(${searchProductPattern})(?![a-z0-9-])`, 'gi')
  : null;
const searchIndexedComplianceRe =
  searchCompNames.size > 0
    ? new RegExp(
        `(?<![a-z0-9-])(${[...searchCompNames]
          .sort((a, b) => b.length - a.length)
          .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('|')})(?![a-z0-9-])`,
        'i',
      )
    : null;
const runSearchFull = (query, effSeg = '') => {
  const rawTrimmed = query
    .trim()
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");
  const rawTokens = rawTrimmed.split(/\s+/).filter(Boolean);
  const cleanedTokens =
    rawTokens.length >= 2
      ? rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t.toLowerCase().replace(/[^a-z0-9]/g, '')))
      : rawTokens;
  const qNorm = rawTrimmed.toLowerCase();
  const stripOuterDelimiters = (s) => {
    let out = s.trim().replace(/^[?!.,:;]+|[?!.,:;]+$/g, '').trim();
    while (
      (out.startsWith('"') && out.endsWith('"')) ||
      (out.startsWith("'") && out.endsWith("'")) ||
      (out.startsWith('(') && out.endsWith(')')) ||
      (out.startsWith('[') && out.endsWith(']')) ||
      (out.startsWith('{') && out.endsWith('}'))
    ) {
      out = out.slice(1, -1).trim().replace(/^[?!.,:;]+|[?!.,:;]+$/g, '').trim();
    }
    return out;
  };
  const qMatchNorm = stripOuterDelimiters(
    cleanedTokens
      .filter((t) => t.toLowerCase().replace(/[^a-z0-9]/g, '') !== 'whats')
      .map((t) => t.replace(/^[?!.,:;]+|[?!.,:;]+$/g, ''))
      .filter(Boolean)
      .join(' ')
      .toLowerCase() || qNorm,
  );
  const complianceKeywordRe =
    /\b(?:pci(?:[\s-]*dss|[\s-]*\d+[a-z]?)?|cis(?:\d+[a-z]?)?|iso(?:[\s/-]+iec)?(?:[\s-]*\d+[a-z]?)?|annex(?:\s+a)?|nist(?:[\s-]*\d+[a-z0-9-]*)?|sp[\s-]*800-\d+[a-z]?|disa|stig(?:\d+[a-z]?)?|nerc|cip|soc(?:\s*2|(?:[\s-]*|\s*[:/]\s*)["'(\[{]?\d+["')\]}]?)(?![/])|fips|hipaa|dora|digital\s+operational\s+resilience|nis(?:(?:[\s-]*|\s*[:/]\s*)["'(\[{]?\d+["')\]}]?)?|gdpr|general\s+data\s+protection|cra|cyber\s+resilience\s+act|eu\s+ai\s+act|ai\s+act|(?:regulation|directive)\s*\(eu|bsi|it-grundschutz|grundschutz|nca|ecc|ncsc|caf(?:\d+[a-z]?)?|cyber\s+assessment\s+framework|sama|uae\s+ia|nesa|nias?|national\s+information\s+assurance|niap|seal|cloud\s+sovereignty|fedramp|srg|cci|cobit|rev(?:ision)?\.?\s*\d+|controls?|benchmark|rules?|articles?|art\.?|reqs?\.?|requirements?|sections?|clauses?|safeguards?)\b/i;
  const isComplianceText = (s) => complianceKeywordRe.test(s) || Boolean(searchIndexedComplianceRe?.test(s));
  const cveIdMatch = rawTrimmed.match(/\bCVE-\d{4}-\d{4,}\b/i);
  let hasProductVersion = false;
  let hasRejectedCoreVersion = false;
  const matchedProductIds = new Set();
  const matchedProductVersions = new Map();
  const matchedProductNames = [];
  const evalProductVerMatch = (full, prodName, rawVerList, offset, input) => {
    const vers = [
      ...rawVerList.matchAll(
        /(?:v\.?\s*[:=-]?\s*)?(\d+\.\d+(?:[a-z]+|\([a-z0-9]+\)|-(?:rc|alpha|beta|pre|preview|dev|ec|ea|ga|sp|patch|nightly|canary|snapshot)[a-z0-9.-]*)?|\d+)/gi,
      ),
    ].map((m) => m[1]);
    if (vers.length === 0) return full;
    const before = input.slice(Math.max(0, offset - 48), offset);
    const normProd = prodName.toLowerCase();
    const pid = searchProductAliasToId.get(normProd);
    const indexedVers = pid ? searchIndexedProductVersions.get(pid) : undefined;
    for (const ver of vers) {
      const isIndexedRelease = Boolean(indexedVers?.has(ver.toLowerCase()));
      const isPlausibleNonCoreVer = (() => {
        const vm = ver.match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
        if (!vm) return false;
        const maj = Number(vm[1]);
        const min = Number(vm[2]);
        if (maj === 0 && min === 0) return false;
        if (indexedVers && indexedVers.size > 0) {
          for (const iv of indexedVers) {
            const im = iv.match(/^(\d+)\.(\d+)$/);
            if (im && Number(im[1]) === maj && min <= Number(im[2])) return true;
          }
          return false;
        }
        return (maj === 1 || (maj === 0 && min >= 1)) && min <= 25;
      })();
      const isValidProductVer =
        isIndexedRelease ||
        (searchCoreProductNames.has(normProd) ? /^(?:4(?:\.(?:1\d|2\d))?|5\.0)$/.test(ver) : isPlausibleNonCoreVer);
      if (/^164\.\d+(?:\([a-z0-9]+\))*$/i.test(ver) && !isIndexedRelease) {
        return full;
      }
      const isPlatformBenchmarkPrefix =
        searchCoreProductNames.has(normProd) &&
        ((/\bcis(?:(?!\bon\b).)*$/i.test(before) &&
          !/\bcis[\s-]+(?:critical\s+security\s+)?(?:controls|v?8(?:\.1)?)\b/i.test(before) &&
          !/\bcis-ocp\b/i.test(before) &&
          ver.includes('.')) ||
          (/\b(?:disa\s+stig|stig)(?:(?!\bon\b).)*$/i.test(before) && /^\d{4,}$/.test(ver)));
      if (!isValidProductVer) {
        if (!isPlatformBenchmarkPrefix) hasRejectedCoreVersion = true;
        return full;
      }
    }
    hasProductVersion = true;
    if (pid) {
      matchedProductIds.add(pid);
      if (!matchedProductVersions.has(pid)) matchedProductVersions.set(pid, new Set());
      for (const ver of vers) matchedProductVersions.get(pid).add(ver.toLowerCase());
    }
    matchedProductNames.push(prodName);
    return prodName;
  };
  const stripProdVerPass = (input, allowConj) => {
    let out = searchProductVersionRe
      ? input.replace(
          searchProductVersionRe,
          (full, prodName, verParen, verBracket, verBrace, verDQuote, verSQuote, verPlain, offset) =>
            evalProductVerMatch(
              full,
              prodName,
              verParen ?? verBracket ?? verBrace ?? verDQuote ?? verSQuote ?? verPlain ?? '',
              offset,
              input,
            ),
        )
      : input;
    if (!hasRejectedCoreVersion && searchProductVersionDecimalConjRe) {
      out = out.replace(searchProductVersionDecimalConjRe, (full, prodName, ver, offset) =>
        evalProductVerMatch(full, prodName, ver, offset, out),
      );
    }
    const isUpgradeIntent = /\b(?:upgrade|upgrading|migrate|migrating|update|updating)\b/i.test(out);
    if ((allowConj || isUpgradeIntent) && !hasRejectedCoreVersion && searchProductVersionConjRe) {
      out = out.replace(searchProductVersionConjRe, (full, prodName, ver, offset) => {
        if (!allowConj && !ver.includes('.')) {
          const after = out.slice(offset + full.length);
          const hasUpgradeVerb =
            /\b(?:upgrade|upgrading|migrate|migrating|update|updating)\b/i.test(full) ||
            (isUpgradeIntent && /\b(?:to|from)\b/i.test(full));
          if (hasUpgradeVerb) {
            if (
              /^\s+(?:clusters?|nodes?|pods?|namespaces?|regions?|zones?|sites?|apps?|workloads?|containers?|vms?|users?|teams?|tenants?|masters?|workers?|environments?|instances?|hours?|days?|weeks?|months?|minutes?)\b/i.test(
                after,
              )
            ) {
              return full;
            }
          } else if (!/^\s*(?:$|[,;?!.)\]}]|\b(?:from|to|and|or|vs\.?|versus|in|on|with|for)\b)/i.test(after)) {
            return full;
          }
        }
        return evalProductVerMatch(full, prodName, ver, offset, out);
      });
    }
    if (!hasRejectedCoreVersion && searchLeadingProductVersionRe) {
      out = out.replace(searchLeadingProductVersionRe, (full, leadIn, fromVer, prefixNum, ver, prodName, offset) => {
        const beforeLead = out.slice(Math.max(0, offset - 48), offset);
        if (isComplianceText(beforeLead)) return full;
        const afterProd = out.slice(offset + full.length);
        if (
          (!fromVer || !fromVer.includes('.')) &&
          !ver.includes('.') &&
          !/\b(?:upgrade|upgrading|migrate|migrating|update|updating|install|installing|version|release|ver\.?)\b/i.test(
            leadIn,
          ) &&
          /^\s+(?:clusters?|nodes?|pods?|namespaces?|projects?|operators?|services?|routes?|deployments?|secrets?|certificates?|certs?|registries|pipelines?|gateways?|ingresses?|meshes?|policies|roles?|groups?|accounts?|keys?|tokens?|volumes?|disks?|backups?|snapshots?|alerts?|scans?|reports?|profiles?|regions?|zones?|sites?|apps?|applications?|workloads?|containers?|images?|builds?|vms?|users?|teams?|tenants?|masters?|workers?|environments?|instances?|networks?|subnets?|firewalls?|proxies|brokers?|queues?|databases?|tables?|buckets?|endpoints?|apis?|agents?|models?|gpus?|cpus?|cores?|daemons?|statefulsets?|configmaps?|jobs?|cronjobs?|controllers?|webhooks?|integrations?|connectors?|plugins?|extensions?|components?|modules?|layers?|tiers?|stages?|steps?|ways?|reasons?|options?|tools?|products?|capabilities)\b/i.test(
            afterProd,
          )
        ) {
          return full;
        }
        if (prefixNum) {
          hasRejectedCoreVersion = true;
          return full;
        }
        const verSpec = fromVer ? `${fromVer}, ${ver}` : ver;
        const replaced = evalProductVerMatch(
          full.slice(leadIn.length),
          prodName,
          verSpec,
          offset + leadIn.length,
          out,
        );
        return `${leadIn}${replaced}`;
      });
    }
    return out;
  };
  let strippedProductVersions = stripProdVerPass(rawTrimmed, false);
  while (hasProductVersion && !hasRejectedCoreVersion) {
    const next = stripProdVerPass(strippedProductVersions, true);
    if (next === strippedProductVersions || next.length >= strippedProductVersions.length) break;
    strippedProductVersions = next;
  }
  const wantsLab = /\b(lab|labs|workshop|exercise)\b/i.test(qNorm);
  const wantsDemo = /\b(demo|demos|walkthrough)\b/i.test(qNorm);
  const wantsRelease = hasProductVersion || /\b(new|release|upgrade)\b|\d+\.\d+|\bv?[2345]\b/i.test(qNorm);
  const controlIntentRe =
    /\b(cis|nist|pci|iso|stig|nerc|cip|cntr-os|sp[\s-]*800-(?:53|190)|controls?|benchmark|compliance|audit|framework|reqs?\.?|requirements?|sections?|clauses?|safeguards?|rules?)\b|\b(?!(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|nis|tls|ssl|aes|sha|rsa|ssh|smb|bgp|arm|amd|x86|fips|cve|http|utf|rfc|rev|ver)-\d)[a-z]{1,4}-\d+(\.\d+)?\b|\b\d+\.\d+\.\d+\b|\ba\.\d+\.\d+\b/i;
  const hasControlIntent = controlIntentRe.test(strippedProductVersions.toLowerCase());
  const makeBoostDocument = (matchNorm) => {
    const cleanMatch = stripOuterDelimiters(matchNorm);
    return (id, _term, stored) => {
      const strId = String(id);
      if (strId.startsWith('release:') && (!wantsRelease || hasControlIntent)) return hasControlIntent ? 0.25 : 0.55;
      if (stored?.type === 'lab') return wantsLab ? 2.5 : 0.7;
      if (stored?.type === 'demo' && wantsDemo) return 2.5;
      if (stored?.type === 'control' && hasControlIntent && strId.startsWith('control:')) {
        const ctrlKey = strId.slice(strId.lastIndexOf(':') + 1).toLowerCase();
        if (
          cleanMatch === ctrlKey ||
          cleanMatch.endsWith(` ${ctrlKey}`) ||
          cleanMatch.endsWith(`-${ctrlKey}`) ||
          cleanMatch.endsWith(`:${ctrlKey}`) ||
          cleanMatch.endsWith(`/${ctrlKey}`) ||
          cleanMatch.endsWith(`(${ctrlKey})`) ||
          cleanMatch.endsWith(`[${ctrlKey}]`) ||
          cleanMatch.endsWith(`{${ctrlKey}}`)
        ) {
          return 2.0;
        }
      }
      if (stored?.type === 'product' && strId.startsWith('product:')) {
        if (isExactProductMatch(strId, String(stored.title ?? ''), cleanMatch, stored.exact_aliases)) return 4.0;
        return 1.5;
      }
      if (stored?.type === 'feature') {
        if (stored.tier === 'core-platform') return effSeg ? 2.48 : 1.65;
        if (stored.tier === 'included-operator') return effSeg ? 1.95 : 1.3;
        if (stored.tier === 'add-on-product' || stored.tier === 'partner-ecosystem') return 0.8;
      }
      if (stored?.type === 'framework') {
        if (
          stored.exact_aliases &&
          String(stored.exact_aliases)
            .split('|')
            .some((a) => a.trim().toLowerCase() === cleanMatch)
        ) {
          return 3.5;
        }
        return 1.8;
      }
      if (stored?.type === 'regulation') {
        if (
          stored.exact_aliases &&
          String(stored.exact_aliases)
            .split('|')
            .some((a) => a.trim().toLowerCase() === cleanMatch)
        ) {
          return 3.5;
        }
      }
      const segs = String(stored?.segments ?? '').split(',').filter(Boolean);
      if (effSeg) {
        if (stored?.type === 'regulation') {
          return segs.includes(effSeg) ? 1.8 : 0.45;
        }
        if (stored?.type === 'track' || stored?.type === 'question' || stored?.type === 'news') {
          if (segs.includes(effSeg)) return 1.5;
        }
      }
      if (stored?.type === 'regulation' || stored?.type === 'track') return 1.15;
      return 1;
    };
  };
  const boostDocument = makeBoostDocument(qMatchNorm);
  const hasComplianceKeyword = isComplianceText(rawTrimmed);
  let strippedStandardNumerals = strippedProductVersions
    .replace(
      /\b(?:nis(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?2["')\]}]?(?:\s+directive)?(?:\s*\(eu\)?\s*2022\/2555\)?)?(?![a-z0-9]|\.[a-z0-9])|soc(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?2["')\]}]?(?:\s+type\s+(?:[12]|ii?)(?![a-z0-9]|\.[a-z0-9]))?(?!\s+type\b))/gi,
      ' ',
    )
    .replace(/\biso(?:[\s/-]+iec)?[\s-]*27001(?:(?:[:\s-]+|\s*[:/]\s*)["'(\[{]?|[:\s-]*["'(\[{])2022["')\]}]?(?![a-z0-9]|\.[a-z0-9]|[:.-]\d)(?!\s*["'(\[{]?\d{4}\b)/gi, 'iso')
    .replace(/\biso(?:[\s/-]+iec)?[\s-]*27001(?![a-z0-9]|\.[a-z0-9]|[:.-]\d)(?!\s*["'(\[{]?\d{4}\b)/gi, 'iso')
    .replace(/\b(?:nist(?:[\s-]*sp)?|sp)[\s-]*800-(?:53(?:(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(?:rev(?:ision)?\.?[\s:/=-]*["'(\[{]?5["')\]}]?|r5)["')\]}]?)?|190)(?![a-z0-9]|\.[a-z0-9])/gi, 'nist')
    .replace(/\bpci(?:[\s-]+dss)?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?4(?:\.0(?:\.1)?)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'pci')
    .replace(
      /\bcis(?:[\s-]+(?!(?:controls?|safeguards?|reqs?|requirements?|rules?|sections?|clauses?)\b)[a-z]+){0,6}(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?1\.8["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi,
      'cis',
    )
    .replace(
      /\bcis(?:[\s-]+(?:critical\s+security\s+)?controls)?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?8(?:\.1)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi,
      'cis',
    )
    .replace(/\b(?:ncsc\s+)?caf(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?4(?:\.0)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'caf')
    .replace(
      /\b(?:qatar\s+)?(?:national\s+information\s+assurance\s+(?:\(nia\)\s+)?standard|nias?)(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?2\.1["')\]}]?(?:\s*\(nias?\s+v?2\.1\))?(?![a-z0-9]|\.[a-z0-9])/gi,
      'nia',
    )
    .replace(/\b(?:disa\s+)?stig(?:[\s-]+[a-z]+){0,6}(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])v2r6["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'stig')
    .replace(/\bhipaa(?:\s+security\s+rule)?\s*\(45\s+cfr\s+part\s+164,\s*subpart\s+c\)/gi, 'hipaa')
    .replace(
      /\b(?:regulation\s*\(eu\)?\s*(?:2016\/679|2022\/2554|2024\/1689|2024\/2847)|directive\s*\(eu\)?\s*2022\/2555)\)?/gi,
      'eu-reg',
    )
    .replace(/\bnerc\s+cip\s+reliability\s+standards\s*\(cip-[0-9.a-z–-]+\)/gi, 'nerc cip')
    .replace(/\bfips[\s-]+140(?:-[23])?(?:\/140-3)?\b/gi, 'fips')
    .replace(/\btls[\s-]+1\.[23]\+?\b/gi, 'tls')
    .replace(/\b(?:aes|sha)[\s-]+(?:128|192|256|384|512)\b/gi, ' ')
    .replace(/\brsa[\s-]+(?:1024|2048|3072|4096)\b/gi, 'rsa')
    .replace(/\b(arm|aarch|amd|x86)-64\b/gi, '$164')
    .replace(/(?<![a-z0-9-])(?:layer|tier|day|phase|step|level|stage|gen|http|utf|rfc|ssh|ssl|smb|bgp)[\s-]+\d+(?:\.\d+)?(?![a-z0-9]|\.[a-z0-9])/gi, ' ')
    .replace(/\b\d+-(?:layer|tier|day|phase|step|level|stage|factor|hour|week|month|year)s?\b/gi, ' ')
    .replace(
      /\b(nist|iso|pci|cis|stig|disa-stig|nerc-cip|cip|hipaa|dora|gdpr|cra|bsi|ecc|caf|nia|soc2?)-(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d+\.\d+(?:\.\d+)*))/gi,
      '$1 ',
    )
    .replace(
      /\b(reqs?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\.|[-:/"'(\[{])\s*(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d+\.\d+(?:\.\d+)*|\d{4,}))/gi,
      '$1 ',
    );
  if (!hasComplianceKeyword) {
    strippedStandardNumerals = strippedStandardNumerals.replace(
      /(?<![a-z0-9-])(?:node|site|zone|rack|pod|host|app|env|dc|az)[\s-]+\d+(?:\.\d+)?(?![a-z0-9]|\.[a-z0-9])/gi,
      ' ',
    );
  }
  const hasProseHyphenOnly =
    strippedStandardNumerals.replace(/[^a-z0-9]/gi, '').length === 0 &&
    /(?<![a-z0-9-])(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az)[\s-]+\d+/i.test(
      rawTrimmed,
    );
  const hasStructuredIdToken =
    /(?<![a-z0-9-])(?!(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|http|utf|rfc|rsa|ssh|ssl|smb|bgp|arm|amd|x86)-\d+(?:\.\d+)?\b)(?!nis-2\b)(?:[a-z]{1,6}(?:-[a-z]{1,6})?[-._]\d+[a-z0-9._()-]*|\d+(?:-\d+)+[a-z]?|\d+\.\d+\.\d+|[a-z]+\d+\.\d*[a-z0-9]*|\d+(?:\.\d+)?[:/]\d+(?:\.\d+)?|\d+_[a-z0-9_]+)(?![a-z0-9])/i.test(
      strippedStandardNumerals,
    ) || /(?<![a-z0-9])v?\d+\.\d+\.\d+(?![a-z0-9])/i.test(strippedStandardNumerals);
  const hasComplianceNumericQuery = hasComplianceKeyword && /\d/.test(strippedStandardNumerals);
  const isoYearEditionMatch = strippedStandardNumerals.match(/\biso(?:[\s/-]+iec)?[\s-]*27001(?:(?:[:\s-]+|\s*[:/]\s*)["'(\[{]?|[:\s-]*["'(\[{])(\d{4})["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
  const nisEditionMatch = strippedStandardNumerals.match(/\bnis(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
  const socEditionMatch = strippedStandardNumerals.match(/\bsoc(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
  const vEditionMatch = hasComplianceKeyword
    ? strippedStandardNumerals.match(
        /\b(pci(?:[\s-]+dss)?|cis(?:[\s-]+(?:controls|benchmark))?|caf|national\s+information\s+assurance\s+(?:\(nia\)\s+)?standard|nias?|iso(?:[\s-]*27001)?)(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])v\.?\s*(\d+(?:\.\d+)?)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i,
      )
    : null;
  const euCitationMatch = strippedStandardNumerals.match(/\b(regulation|directive)\s*\(eu\)?\s*(\d{4})\/(\d+)\)?/i);
  const articleNumMatch = strippedStandardNumerals.match(
    /\b(?:art(?:icle)?\.?)[\s:/=-]*["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i,
  );
  const frameworkControlSubmatch = strippedStandardNumerals.match(
    /\b(?:pci(?:[\s-]+dss)?|cis|iso(?:27001)?|annex(?:\s+a)?|nist|disa\s+stig|stig|nerc(?:\s+cip)?|hipaa|dora|gdpr|cra|eu\s+ai\s+act|bsi|nca(?:\s+ecc)?|ecc|ncsc\s+caf|caf)\b[^\n]{0,30}(?:(?<![a-z0-9.])(\d+\.\d+(?:\.\d+)*)|(?<![a-z0-9.-])(\d+(?:-\d+)+))(?![a-z0-9(-]|\.[a-z0-9])/i,
  );
  const frameworkBareIntMatch =
    !articleNumMatch && !frameworkControlSubmatch
      ? strippedStandardNumerals.match(
          /\b(?:pci(?:[\s-]+dss)?|cis|iso(?:27001)?|annex(?:\s+a)?|nist|disa\s+stig|stig|nerc(?:\s+cip)?|cip)\b(?:[\s-]+(?:reqs?\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?|benchmark))?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(\d{1,3})["')\]}]?(?![a-z0-9(-]|\.[a-z0-9])/i,
        )
      : null;
  const descriptorControlSubmatch = strippedStandardNumerals.match(
    /\b(?:reqs?\.?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\s+|[-:/.(\[{]\s*)(?:(?<![a-z0-9.])(\d+\.\d+(?:\.\d+)*)|(?<![a-z0-9.-])(\d+(?:-\d+)+)|(?<![a-z0-9-])(\d{4,}))(?![a-z0-9(]|\.[a-z0-9])/i,
  );
  const stigNumericMatch = strippedStandardNumerals.match(
    /\b(?:disa\s+)?stig\b[^\n]{0,20}(?<![a-z0-9-])(\d{4,})(?![a-z0-9]|\.[a-z0-9])/i,
  );
  const explicitControlId = cveIdMatch
    ? undefined
    : (strippedStandardNumerals.match(
        /(?<![a-z0-9.-])(?!(?:NIS-2|REV-\d+|ART-\d+|VER-\d+)\b)(?:CNTR-[A-Z]+-\d+|CIP-\d{3}(?:-\d+(?:\.\d+[a-z]?)?)?|SRG-[A-Z]+-\d+|SV-\d+(?:r\d+)?(?:_rule)?|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d+(?:\.\d+)*\.A\d+|[A-Z]{2,4}\.\d+(?:\.\d+)+|CC\d+(?:\.\d+)*|164\.\d+(?:\([a-z0-9]+\))*|[A-Z]{2,3}-\d+(?:\(\d+\))?|A\.\d+(?:\.\d+)?|\d+(?:-\d+)+|\d+\.\d+\.\d+)(?![a-z0-9(]|\.[a-z0-9])/i,
      )?.[0] ??
      rawTrimmed.match(/\bSOC\s*2\b[^\n]{0,20}(?<![a-z0-9])((?:CC|A|C|PI|P)\d+(?:\.\d+)*)(?![a-z0-9]|\.[a-z0-9])/i)?.[1] ??
      rawTrimmed.match(/\b(?:ncsc\s+)?caf\b[^\n]{0,20}(?<![a-z0-9])([A-Z]\d+\.[a-z])(?![a-z0-9]|\.[a-z0-9])/i)?.[1] ??
      stigNumericMatch?.[1] ??
      descriptorControlSubmatch?.slice(1).find(Boolean) ??
      frameworkControlSubmatch?.slice(1).find(Boolean) ??
      frameworkBareIntMatch?.[1] ??
      rawTrimmed.match(/§\s*(\d+(?:\.\d+)*)/)?.[1]);
  const revNumMatch =
    hasComplianceKeyword || Boolean(explicitControlId)
      ? strippedStandardNumerals.match(/\brev(?:ision)?\.?[\s:/=-]*["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i)
      : null;
  const isHipaaCfrId = Boolean(explicitControlId && /^164\.\d+/.test(explicitControlId));
  const isStigNumericId = Boolean(
    (stigNumericMatch?.[1] && explicitControlId === stigNumericMatch[1]) ||
      (descriptorControlSubmatch?.[3] && explicitControlId === descriptorControlSubmatch[3]),
  );
  const isFrameworkDottedControl = Boolean(
    frameworkControlSubmatch?.slice(1).find(Boolean) &&
      explicitControlId === frameworkControlSubmatch.slice(1).find(Boolean) &&
      !/^164\.\d+/.test(explicitControlId ?? ''),
  );
  const isFrameworkBareInt = Boolean(frameworkBareIntMatch?.[1] && explicitControlId === frameworkBareIntMatch[1]);
  const isExplicitControlIdQuery = Boolean(
    explicitControlId || articleNumMatch || hasStructuredIdToken || hasComplianceNumericQuery,
  );
  const isProtectedBenchmarkPlatformName = (normProd, before) =>
    searchCoreProductNames.has(normProd) &&
    ((/\bcis(?:(?!\bon\b).)*$/i.test(before) &&
      !/\bcis(?:(?!\bon\b).)*(?:\b(?:controls?|safeguards?|req(?:uirements?)?\.?|rules?|sections?|clauses?|benchmark|ocp|openshift|audit|compliance|standards?|frameworks?|regulations?|directives?|v?8(?:\.1)?)\b|\d)/i.test(
        before,
      ) &&
      !/\bcis-ocp\b/i.test(before) &&
      !(
        !explicitControlId &&
        !/\bfor\s+red\s+hat\s*$/i.test(before) &&
        /\b(?:audit|compliance|standards?|frameworks?|regulations?|directives?|benchmarks?|reqs?\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?)\b[\s-]+cis\b/i.test(
          before,
        )
      )) ||
      (/\b(?:disa\s+stig|stig)(?:(?!\bon\b).)*$/i.test(before) &&
        (/\bfor\s+red\s+hat\s*$/i.test(before) || Boolean(explicitControlId)) &&
        !/\bdisa-stig-ocp\b/i.test(before)));
  if ((hasComplianceKeyword || Boolean(explicitControlId) || Boolean(articleNumMatch)) && searchProductNameRe) {
    for (const m of strippedProductVersions.matchAll(searchProductNameRe)) {
      const pname = m[1];
      const normProd = pname.toLowerCase();
      const offset = m.index ?? 0;
      const before = strippedProductVersions.slice(Math.max(0, offset - 48), offset);
      if (isProtectedBenchmarkPlatformName(normProd, before)) {
        continue;
      }
      const pid = searchProductAliasToId.get(normProd);
      if (pid) {
        matchedProductIds.add(pid);
        matchedProductNames.push(pname);
      }
    }
  }
  const hasMatchedProduct = hasProductVersion || matchedProductIds.size > 0;
  const normalizeRevToken = (t) =>
    t
      .replace(/(^|["'([{:\/=-])revisions?\.?(?=$|["')\]}:\/?!.,;=-])/gi, '$1rev')
      .replace(/(^|["'([{:\/=-])rev(?:ision)?\.?[-:/=(\[{]*(\d+)(?=$|["')\]}:\/?!.,;=-])/gi, '$1rev $2')
      .replace(/(^|["'([{:\/-])(sp|nist)800-(53|190)(?=$|["'()[\]{}:\/?!.,;-])/gi, '$1$2 800-$3')
      .replace(/(^|["'([{:\/])(arm|aarch|amd|x86)-64(?=$|["')\]}:\/?!.,;])/gi, '$1$264');
  const allMatchedVers = new Set();
  for (const vs of matchedProductVersions.values()) for (const v of vs) allMatchedVers.add(v);
  const normalizeProductVerToken = (t) =>
    t.replace(
      /(^|["'(\[{:/,;+~|&=–—>→.-])v\.?(\d+(?:\.\d+)?)(?=$|["')\]}?!.,:;/:+~|&=–—→.-])/gi,
      (full, sep, v) => (allMatchedVers.has(v.toLowerCase()) ? `${sep}${v}` : full),
    );
  const normalizeArticleToken = (t) => {
    if (!articleNumMatch) return t;
    return t
      .replace(/(^|["'([{:\/=-])articles?\.?(?=$|["')\]}:\/?!.,;=-])/gi, '$1art')
      .replace(/(^|["'([{:\/=-])(?:art(?:icle)?\.?)[-:/=(\[{]*(\d+)/gi, '$1art $2');
  };
  const normalizeSearchToken = (t) => normalizeProductVerToken(normalizeRevToken(normalizeArticleToken(t)));
  const mergeSpacedVTokens = (tokens) => {
    const merged = [];
    for (let i = 0; i < tokens.length; i++) {
      const cur = tokens[i];
      const next = tokens[i + 1];
      const vLead = cur.match(/^(["'(\[{]?)v\.?$/i);
      if (vLead && next && /^\d+(?:\.\d+)*["')\]}]?$/.test(next)) {
        merged.push(`${vLead[1]}v${next}`);
        i++;
      } else {
        merged.push(cur);
      }
    }
    return merged;
  };
  const normalizedSearchTokens = mergeSpacedVTokens(cleanedTokens).map(normalizeSearchToken);
  const isControlPrefixToken = (tokens, idx) => {
    const norm = tokens[idx].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (SEARCH_CONTROL_PREFIX_WORDS.has(norm)) return true;
    if (norm === 'controls') {
      return !(idx > 0 && /(?:^|[^a-z0-9])cis[^a-z0-9]*$/i.test(tokens[idx - 1]));
    }
    return false;
  };
  const attachedControlPrefixRe =
    /(^|["'(\[{:/-])(?:reqs?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\.|[-:/"'(\[{])+(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d))/i;
  const strippedControlPrefix =
    Boolean(explicitControlId) &&
    normalizedSearchTokens.some(
      (t, idx) => isControlPrefixToken(normalizedSearchTokens, idx) || attachedControlPrefixRe.test(t),
    );
  const searchTokens =
    explicitControlId || articleNumMatch
      ? normalizedSearchTokens
          .filter((t, idx) => {
            const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
            return !isControlPrefixToken(normalizedSearchTokens, idx) && norm !== 'audit';
          })
          .map((t) => t.replace(attachedControlPrefixRe, '$1'))
          .filter(Boolean)
      : normalizedSearchTokens;
  const effectiveQuery =
    searchTokens.length > 0 ? searchTokens.join(' ') : cleanedTokens.length > 0 ? cleanedTokens.join(' ') : rawTrimmed;
  const cleanedStrippedProductQuery = mergeSpacedVTokens(strippedProductVersions.trim().split(/\s+/).filter(Boolean))
    .map(normalizeSearchToken)
    .filter((t) => {
      const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
      return norm.length > 0 && !SEARCH_STOP_WORDS.has(norm) && norm !== 'help';
    })
    .join(' ');
  const allowOrFallback = !cveIdMatch && !isExplicitControlIdQuery && !hasRejectedCoreVersion;
  const sanitizeOrTokens = (tokens) =>
    tokens
      .map((t) =>
        t
          .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '')
          .replace(/^((?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|http|utf|rfc|rsa|ssh|ssl|smb|bgp))-\d+(?:\.\d+)?$/i, '$1')
          .replace(/^\d+-((?:layer|tier|day|phase|step|level|stage|factor|hour|week|month|year)s?)$/i, '$1'),
      )
      .filter((t) => {
        const norm = t.replace(/[^a-z0-9]/gi, '');
        return norm.length >= 3 && !/^\d+$/.test(norm);
      })
      .join(' ');
  const orFallbackQuery = sanitizeOrTokens(cleanedTokens);
  const cleanedStrippedOrQuery = sanitizeOrTokens(
    cleanedStrippedProductQuery.trim().split(/\s+/).filter(Boolean),
  );
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let rawComplianceOnly = strippedProductVersions;
  for (const pname of [...new Set(matchedProductNames)].sort((a, b) => b.length - a.length)) {
    rawComplianceOnly = rawComplianceOnly.replace(
      new RegExp(`(?<![a-z0-9])${escapeRe(pname)}(?![a-z0-9])`, 'gi'),
      (full, offset) => {
        const before = rawComplianceOnly.slice(Math.max(0, offset - 48), offset);
        if (isProtectedBenchmarkPlatformName(pname.toLowerCase(), before)) {
          return full;
        }
        return ' ';
      },
    );
  }
  const complianceOnlyQuery = mergeSpacedVTokens(
    rawComplianceOnly
      .replace(/^[\s:/]+|[\s:/]+$/g, '')
      .split(/\s+/)
      .filter(Boolean),
  )
    .map(normalizeSearchToken)
    .filter((t) => {
      const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
      return norm.length > 0 && !SEARCH_STOP_WORDS.has(norm) && !SEARCH_COMPLIANCE_GLUE_WORDS.has(norm);
    })
    .join(' ');
  const isFuzzyAllowed = (term) =>
    /\d/.test(term) || term.length < 7 || searchProductAliasToId.has(term) ? false : 0.15;
  const andHits = searchIdx.search(effectiveQuery, {
    boost: { title: 4, aliases: 5, tags: 2, text: 1 },
    prefix: (term) => !cveIdMatch && !isExplicitControlIdQuery && !/\d/.test(term) && term.length >= 4,
    fuzzy: (term) => (cveIdMatch || isExplicitControlIdQuery ? false : isFuzzyAllowed(term)),
    combineWith: 'AND',
    boostDocument,
  });
  let cveRetryHits = andHits;
  if (cveIdMatch && !andHits.some((h) => h.type === 'cve')) {
    const directCveHits = searchIdx.search(cveIdMatch[0], {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: false,
      fuzzy: false,
      combineWith: 'AND',
      boostDocument,
    });
    if (andHits.length === 0) {
      cveRetryHits = directCveHits;
    } else {
      const seen = new Set(andHits.map((h) => h.id));
      const extraCves = directCveHits.filter((h) => h.type === 'cve' && !seen.has(h.id));
      cveRetryHits = [...extraCves, ...andHits];
    }
  }
  const isAllReleases = (list) => list.length > 0 && list.every((h) => String(h.id).startsWith('release:'));
  const hasFrameworkOrRegHit = (list) => list.some((h) => h.type === 'framework' || h.type === 'regulation');
  const missingMatchedProductHit =
    hasProductVersion &&
    matchedProductIds.size > 0 &&
    !cveRetryHits.some((h) => {
      const sid = String(h.id);
      if (h.type === 'product' && sid.startsWith('product:')) {
        return matchedProductIds.has(sid.slice('product:'.length));
      }
      if (sid.startsWith('release:')) {
        const [, relProd, relVer] = sid.split(':');
        const queriedVers = matchedProductVersions.get(relProd);
        if (!queriedVers || !relVer) return false;
        const relVerLower = relVer.toLowerCase();
        return [...queriedVers].some((v) => relVerLower === v || relVerLower.startsWith(`${v}.`));
      }
      return false;
    });
  const leadingNonStopToken = strippedStandardNumerals
    .trim()
    .split(/\s+/)
    .find((t) => {
      const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
      return norm.length > 0 && !SEARCH_STOP_WORDS.has(norm) && !/^(?:whats|hows|wheres|whos|whens|whys|its|thats)$/.test(norm);
    });
  const leadingNonStopTokenClean = leadingNonStopToken?.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '') ?? '';
  const hasLeadingOrphanNumber =
    !hasProductVersion &&
    !cveIdMatch &&
    hasComplianceNumericQuery &&
    !explicitControlId &&
    !articleNumMatch &&
    Boolean(leadingNonStopTokenClean && /^v?\d+(?:\.\d+)?$/i.test(leadingNonStopTokenClean));
  const preRetryHits =
    hasLeadingOrphanNumber ||
    (!cveIdMatch && hasRejectedCoreVersion) ||
    (!cveIdMatch && hasComplianceNumericQuery && !explicitControlId && !articleNumMatch && isAllReleases(cveRetryHits))
      ? []
      : cveRetryHits;
  const cveExactRe = cveIdMatch ? new RegExp(`(?<![a-z0-9-])${escapeRe(cveIdMatch[0])}(?!\\d)`, 'i') : null;
  const articleExactRe =
    !cveExactRe && !explicitControlId && articleNumMatch
      ? new RegExp(`\\bart(?:icle)?\\.?\\s*${escapeRe(articleNumMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
      : null;
  const controlExactRe =
    !cveExactRe && explicitControlId
      ? new RegExp(
          `${isStigNumericId ? '(?<![0-9.])' : '(?<![a-z0-9.-])'}${escapeRe(explicitControlId)}(?![0-9(]|\\.[a-z0-9])`,
          'i',
        )
      : null;
  const bareIntPrimaryRe =
    isFrameworkBareInt && explicitControlId
      ? new RegExp(`^(?:CIP-)?${escapeRe(explicitControlId)}$`, 'i')
      : null;
  const matchesExplicitControl = (h) => {
    if (h.type !== 'control') return false;
    if (bareIntPrimaryRe) {
      const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
      const primaryKey = /^CIP-\d{3}-/i.test(ctrlKey) ? ctrlKey.slice(0, 7) : ctrlKey;
      return bareIntPrimaryRe.test(primaryKey);
    }
    if (isFrameworkDottedControl && controlExactRe) {
      const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
      return controlExactRe.test(ctrlKey) || (/^A\./i.test(ctrlKey) && controlExactRe.test(ctrlKey.slice(2)));
    }
    if (controlExactRe) {
      return (
        controlExactRe.test(h.id) ||
        controlExactRe.test(h.title) ||
        controlExactRe.test(h.exact_aliases ?? '') ||
        controlExactRe.test(h.text ?? '')
      );
    }
    return true;
  };
  const shouldRetryControlWithoutProductVersion =
    hasMatchedProduct &&
    !cveIdMatch &&
    !hasRejectedCoreVersion &&
    Boolean(explicitControlId) &&
    !preRetryHits.some(matchesExplicitControl) &&
    Boolean(cleanedStrippedProductQuery);
  const controlRetryTokens = cleanedStrippedProductQuery.split(/\s+/);
  const controlRetryQuery = shouldRetryControlWithoutProductVersion
    ? controlRetryTokens
        .filter((t, idx) => {
          const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
          return !isControlPrefixToken(controlRetryTokens, idx) && norm !== 'audit';
        })
        .map((t) => t.replace(attachedControlPrefixRe, '$1'))
        .filter(Boolean)
        .join(' ')
    : '';
  const controlCompTokens = complianceOnlyQuery ? complianceOnlyQuery.split(/\s+/) : [];
  const controlComplianceOnlyQuery =
    shouldRetryControlWithoutProductVersion && complianceOnlyQuery
      ? controlCompTokens
          .filter((t, idx) => {
            const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
            return !isControlPrefixToken(controlCompTokens, idx) && norm !== 'audit';
          })
          .map((t) => t.replace(attachedControlPrefixRe, '$1'))
          .filter(Boolean)
          .join(' ')
      : '';
  const shouldRetryArticleWithoutProduct =
    hasMatchedProduct &&
    !cveIdMatch &&
    !hasRejectedCoreVersion &&
    Boolean(articleNumMatch) &&
    !preRetryHits.some((h) => h.type === 'regulation') &&
    Boolean(complianceOnlyQuery);
  const shouldRetryWithoutProductVersion =
    hasProductVersion &&
    !cveIdMatch &&
    !hasRejectedCoreVersion &&
    !isExplicitControlIdQuery &&
    Boolean(cleanedStrippedProductQuery) &&
    ((hasComplianceKeyword && (preRetryHits.length === 0 || !hasFrameworkOrRegHit(preRetryHits))) ||
      (!hasComplianceKeyword && (preRetryHits.length === 0 || missingMatchedProductHit)));
  const retryBoostDocument = cleanedStrippedProductQuery
    ? makeBoostDocument(cleanedStrippedProductQuery.toLowerCase())
    : boostDocument;
  let hits;
  if (shouldRetryControlWithoutProductVersion && controlRetryQuery) {
    const prodCtrlHits = searchIdx.search(controlRetryQuery, {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: false,
      fuzzy: false,
      combineWith: 'AND',
      boostDocument: retryBoostDocument,
    });
    if (prodCtrlHits.some(matchesExplicitControl) || !controlComplianceOnlyQuery) {
      hits = prodCtrlHits;
    } else {
      hits = searchIdx.search(controlComplianceOnlyQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: false,
        fuzzy: false,
        combineWith: 'AND',
        boostDocument: makeBoostDocument(controlComplianceOnlyQuery.toLowerCase()),
      });
    }
  } else if (shouldRetryArticleWithoutProduct && complianceOnlyQuery) {
    const artCompTokens = complianceOnlyQuery.split(/\s+/);
    const artQuery =
      artCompTokens
        .filter((t, idx) => {
          const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
          return !isControlPrefixToken(artCompTokens, idx) && norm !== 'audit';
        })
        .join(' ') || complianceOnlyQuery;
    hits = searchIdx.search(artQuery, {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: false,
      fuzzy: false,
      combineWith: 'AND',
      boostDocument: makeBoostDocument(artQuery.toLowerCase()),
    });
  } else if (shouldRetryWithoutProductVersion) {
    hits = searchIdx.search(cleanedStrippedProductQuery, {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: (term) => !/\d/.test(term) && term.length >= 4,
      fuzzy: isFuzzyAllowed,
      combineWith: 'AND',
      boostDocument: retryBoostDocument,
    });
  } else {
    hits = preRetryHits;
  }
  if (
    hasProductVersion &&
    !hasRejectedCoreVersion &&
    !hasComplianceKeyword &&
    !explicitControlId &&
    matchedProductNames.length > 0 &&
    allMatchedVers.size > 0 &&
    (/\b(?:upgrade|upgrading|update|updating|migrate|migrating|install|installing)\b/i.test(qNorm) ||
      allMatchedVers.size >= 2 ||
      stripOuterDelimiters(cleanedStrippedProductQuery.toLowerCase()) === matchedProductNames[0].toLowerCase())
  ) {
    const targetVer = [...allMatchedVers][allMatchedVers.size - 1] ?? '';
    const hasTargetReleaseInTop3 = hits.slice(0, 3).some(
      (h) =>
        String(h.id).startsWith('release:') &&
        matchedProductIds.has(String(h.id).split(':')[1] ?? '') &&
        (String(h.id).split(':')[2] ?? '').toLowerCase() === targetVer,
    );
    if (targetVer && !hasTargetReleaseInTop3) {
      const prodVerQuery = `${matchedProductNames[0]} ${targetVer}`;
      const directProdVerHits = searchIdx.search(prodVerQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        combineWith: 'AND',
        boostDocument: makeBoostDocument(prodVerQuery.toLowerCase()),
      });
      const targetReleaseHits = directProdVerHits.filter((h) => {
        const sid = String(h.id);
        if (!sid.startsWith('release:')) return false;
        const [, relProd, relVer] = sid.split(':');
        const relVerLower = (relVer ?? '').toLowerCase();
        return (
          matchedProductIds.has(relProd ?? '') &&
          (relVerLower === targetVer || relVerLower.startsWith(`${targetVer}.`))
        );
      });
      if (targetReleaseHits.length > 0) {
        const directIds = new Set(targetReleaseHits.map((h) => h.id));
        const restHits = hits.filter((h) => !directIds.has(h.id));
        const hasExplicitReleaseCue =
          /\b(?:upgrade|upgrading|update|updating|migrate|migrating|install|installing|version|release|ver\.?|v\.?)\b|->|=>|→|\bto\b/i.test(
            qNorm,
          );
        const topIsMatchedProduct =
          restHits[0]?.type === 'product' &&
          String(restHits[0].id).startsWith('product:') &&
          matchedProductIds.has(String(restHits[0].id).slice('product:'.length));
        hits =
          topIsMatchedProduct && !hasExplicitReleaseCue
            ? [restHits[0], ...targetReleaseHits, ...restHits.slice(1)]
            : [...targetReleaseHits, ...restHits];
      }
    }
  }
  const compNorm = stripOuterDelimiters(complianceOnlyQuery.toLowerCase());
  const compNormCore = (() => {
    if (searchCompNames.has(compNorm)) return compNorm;
    const descWord =
      '(?:compliance|audit|reqs?\\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?|frameworks?|standards?|regulations?|directives?|benchmarks?)';
    const leadRe = new RegExp(`^${descWord}\\s+`, 'i');
    const trailRe = new RegExp(`\\s+${descWord}$`, 'i');
    const reduce = (first, second) => {
      let cur = compNorm;
      while (cur) {
        if (searchCompNames.has(cur)) return cur;
        const next = first.test(cur)
          ? cur.replace(first, '').trim()
          : second.test(cur)
            ? cur.replace(second, '').trim()
            : '';
        if (!next || next === cur) break;
        cur = next;
      }
      return cur;
    };
    const leadFirst = reduce(leadRe, trailRe);
    if (leadFirst && searchCompNames.has(leadFirst)) return leadFirst;
    const trailFirst = reduce(trailRe, leadRe);
    if (trailFirst && searchCompNames.has(trailFirst)) return trailFirst;
    return leadFirst || trailFirst || compNorm;
  })();
  const hasExactComplianceHit = (list) =>
    list.some(
      (h) =>
        (h.type === 'framework' || h.type === 'regulation') &&
        String(h.exact_aliases ?? '')
          .split('|')
          .some((a) => {
            const al = a.trim().toLowerCase();
            const alNoStops = al
              .replace(/\b(?:for|of|the|and|in|on|to|with)\b/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            return (
              al === compNorm ||
              alNoStops === compNorm ||
              (Boolean(compNormCore) && (al === compNormCore || alNoStops === compNormCore))
            );
          }),
    );
  const hasCompDescriptorReduced = Boolean(compNormCore && compNormCore !== compNorm);
  const isTrailingAuditControlQuery =
    !hasMatchedProduct && /\s+audit$/i.test(compNorm) && hits[0]?.type === 'control';
  const needsComplianceMerge =
    hasComplianceKeyword &&
    !hasRejectedCoreVersion &&
    !isExplicitControlIdQuery &&
    Boolean(complianceOnlyQuery) &&
    (hasMatchedProduct
      ? !hasFrameworkOrRegHit(hits) ||
        (Boolean((compNorm && searchCompNames.has(compNorm)) || (compNormCore && searchCompNames.has(compNormCore))) &&
          !hasExactComplianceHit(hits.slice(0, 1)))
      : hasCompDescriptorReduced &&
        (!hasFrameworkOrRegHit(hits) ||
          (Boolean(searchCompNames.has(compNormCore)) && !hasExactComplianceHit(hits.slice(0, 1)))));
  let rawFinalHits;
  if (hits.length > 0 && !needsComplianceMerge) {
    rawFinalHits = hits;
  } else if (needsComplianceMerge && complianceOnlyQuery) {
    const compBoostDocument = makeBoostDocument(compNormCore || compNorm);
    let compAndHits = searchIdx.search(complianceOnlyQuery, {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: (term) => !/\d/.test(term) && term.length >= 4,
      fuzzy: isFuzzyAllowed,
      combineWith: 'AND',
      boostDocument: compBoostDocument,
    });
    if (
      hasCompDescriptorReduced &&
      ((searchCompNames.has(compNormCore) && !hasExactComplianceHit(compAndHits)) || !hasFrameworkOrRegHit(compAndHits))
    ) {
      compAndHits = searchIdx.search(compNormCore, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        combineWith: 'AND',
        boostDocument: compBoostDocument,
      });
    }
    const compExactCtrlMatches = compAndHits.filter((h) => {
      if (h.type !== 'control') return false;
      const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
      return new RegExp(`(?<![a-z0-9.-])${escapeRe(ctrlKey)}(?![a-z0-9]|\\.[a-z0-9])`, 'i').test(complianceOnlyQuery);
    });
    const fwRegMatches = [
      ...compAndHits.filter((h) => h.type === 'regulation' || h.type === 'framework'),
      ...compExactCtrlMatches,
    ];
    const compNormWords = compNorm.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const titleMatchesComp = (h) => {
      const hay = `${h.id ?? ''} ${h.title ?? ''} ${h.exact_aliases ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      return compNormWords.length > 0 && compNormWords.every((w) => new RegExp(`\\b${escapeRe(w)}\\b`).test(hay));
    };
    const exactTermResMatches = compAndHits.filter(
      (h) => (h.type === 'term' || h.type === 'resource') && titleMatchesComp(h),
    );
    const baseIsEmpty = hits.length === 0 || isAllReleases(hits);
    const termResMatches =
      exactTermResMatches.length > 0
        ? exactTermResMatches
        : baseIsEmpty
          ? compAndHits.filter((h) => h.type === 'term' || h.type === 'resource')
          : [];
    const compMatches =
      fwRegMatches.length > 0
        ? fwRegMatches
        : termResMatches.length > 0
          ? termResMatches
          : baseIsEmpty
            ? compAndHits.filter((h) => h.type === 'feature')
            : [];
    if (compMatches.length > 0) {
      const baseHits = isAllReleases(hits) ? [] : hits;
      const compIds = new Set(compMatches.map((h) => h.id));
      const filteredBaseHits = baseHits.filter((h) => !compIds.has(h.id));
      const seen = new Set([...compIds, ...filteredBaseHits.map((h) => h.id)]);
      const extraProducts = [];
      if (filteredBaseHits.length === 0 && matchedProductNames.length > 0) {
        const prodHits = searchIdx.search(matchedProductNames[0], {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: false,
          fuzzy: false,
          combineWith: 'AND',
          boostDocument: makeBoostDocument(matchedProductNames[0].toLowerCase()),
        });
        for (const ph of prodHits) {
          if (
            ph.type === 'product' &&
            String(ph.id).startsWith('product:') &&
            matchedProductIds.has(String(ph.id).slice('product:'.length)) &&
            !seen.has(ph.id)
          ) {
            extraProducts.push(ph);
            seen.add(ph.id);
          }
        }
      }
      rawFinalHits =
        isTrailingAuditControlQuery && filteredBaseHits.length > 0
          ? [filteredBaseHits[0], ...compMatches, ...extraProducts, ...filteredBaseHits.slice(1)]
          : [...compMatches, ...extraProducts, ...filteredBaseHits];
    } else if (allowOrFallback && cleanedStrippedOrQuery) {
      rawFinalHits = searchIdx.search(cleanedStrippedOrQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        boostDocument: retryBoostDocument,
      });
    } else {
      rawFinalHits = hits;
    }
  } else if (
    allowOrFallback &&
    (hasProductVersion && hasComplianceKeyword ? cleanedStrippedOrQuery : orFallbackQuery)
  ) {
    rawFinalHits = searchIdx.search(
      hasProductVersion && hasComplianceKeyword ? cleanedStrippedOrQuery : orFallbackQuery,
      {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        boostDocument: hasProductVersion && hasComplianceKeyword ? retryBoostDocument : boostDocument,
      },
    );
  } else {
    rawFinalHits = hits;
  }
  if (hasRejectedCoreVersion) {
    rawFinalHits = [];
  }
  const exactIdRe = cveExactRe ?? controlExactRe ?? articleExactRe;
  const idFilteredHits = exactIdRe
    ? rawFinalHits.filter((h) => {
        if (bareIntPrimaryRe) {
          if (h.type !== 'control') return false;
          const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
          const primaryKey = /^CIP-\d{3}-/i.test(ctrlKey) ? ctrlKey.slice(0, 7) : ctrlKey;
          return bareIntPrimaryRe.test(primaryKey);
        }
        if (isFrameworkDottedControl && controlExactRe) {
          if (h.type !== 'control') return false;
          const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
          return controlExactRe.test(ctrlKey) || (/^A\./i.test(ctrlKey) && controlExactRe.test(ctrlKey.slice(2)));
        }
        return (
          exactIdRe.test(h.id) ||
          exactIdRe.test(h.title) ||
          exactIdRe.test(h.exact_aliases ?? '') ||
          exactIdRe.test(h.citations ?? '') ||
          exactIdRe.test(h.text ?? '')
        );
      })
    : rawFinalHits;
  const revExactRe =
    !cveExactRe && revNumMatch
      ? new RegExp(`\\brev(?:ision)?\\.?\\s*${escapeRe(revNumMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
      : null;
  const editionExactRe = !cveExactRe
    ? isoYearEditionMatch
      ? new RegExp(`27001[:\\s-]+${escapeRe(isoYearEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
      : nisEditionMatch
        ? new RegExp(`\\bnis[\\s-]*${escapeRe(nisEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
        : socEditionMatch
          ? new RegExp(`\\bsoc[\\s-]*${escapeRe(socEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
          : vEditionMatch
            ? new RegExp(
                `\\b${escapeRe(vEditionMatch[1]).replace(/[\s-]+/g, '[\\s-]+')}[\\s-]+\\(?v${escapeRe(vEditionMatch[2])}\\)?(?![0-9]|\\.[a-z0-9])`,
                'i',
              )
            : euCitationMatch
              ? new RegExp(
                  `\\b${escapeRe(euCitationMatch[1])}\\s*\\(eu\\)?\\s*${escapeRe(euCitationMatch[2])}\\/${escapeRe(euCitationMatch[3])}(?![0-9])`,
                  'i',
                )
              : null
    : null;
  const revFilteredHits = revExactRe
    ? idFilteredHits.filter(
        (h) =>
          revExactRe.test(h.id) ||
          revExactRe.test(h.title) ||
          revExactRe.test(h.exact_aliases ?? '') ||
          revExactRe.test(h.text ?? ''),
      )
    : idFilteredHits;
  const editionFilteredHits = editionExactRe
    ? revFilteredHits.filter(
        (h) =>
          editionExactRe.test(h.id) ||
          editionExactRe.test(h.title) ||
          editionExactRe.test(h.exact_aliases ?? '') ||
          editionExactRe.test(h.text ?? ''),
      )
    : revFilteredHits;
  const finalHits = strippedControlPrefix
    ? editionFilteredHits.filter((h) => h.type === 'control' || (isHipaaCfrId && h.type === 'regulation'))
    : editionFilteredHits;
  return {
    hits: finalHits,
    hasExplicitControlIntent: hasControlIntent,
    hasProseHyphenOnly,
    qMatchNorm,
  };
};

// Verify zero raw Markdown in stored search snippets
for (const doc of Object.values(rawIdx.storedFields ?? {})) {
  if (hasRawMarkdown(doc.text)) {
    check('Pillar 7: Search', `search_doc:${doc.route}:no_raw_md`, false, `Raw Markdown leaked into search-index snippet: "${String(doc.text).slice(0, 100)}"`);
  }
}

const searchAssertions = [
  { q: 'pci 6.3', expectTop1: 'control:pci-dss-4:6.3', forbidTop3: 'control:pci-dss-4:3.6' },
  { q: 'nerc cip 007', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'pci', expectInTop3: 'framework:pci-dss-4' },
  { q: 'cis', expectInTop3: 'framework:cis-ocp' },
  { q: 'nist', expectInTop3: 'framework:nist-800-53-r5' },
  { q: 'nerc cip', expectInTop3: 'framework:nerc-cip' },
  { q: 'iso 27001', expectInTop3: 'framework:iso-27001-2022' },
  { q: 'openshift', expectTop1: 'product:ocp' },
  { q: 'ocp', expectTop1: 'product:ocp' },
  { q: 'rhcl', expectTop1: 'product:connectivity-link' },
  { q: 'rhbk', expectTop1: 'product:keycloak' },
  { q: 'rhoai', expectTop1: 'product:openshift-ai' },
  { q: 'Red Hat Dependency Analytics', expectTop1: 'product:rhda' },
  { q: 'rhacs', expectTop1: 'product:rhacs', forbidTop5: ['product:rhcs', 'product:rhads-ssc', 'product:acm'] },
  { q: 'rhacm', expectTop1: 'product:acm', forbidTop5: ['product:rhacs'] },
  { q: 'openshell', expectInTop3: 'feature:openshift-ai/openshell-agent-sandboxing' },
  { q: 'minimal latency overhead', expectTop1: 'question:ai-and-model-security/sandbox-autonomous-ai-agents-openshell' },
  { q: 'spire', expectTop1: 'product:ztwim' },
  { q: 'lightwell', expectTop1: 'product:lightwell' },
  { q: 'trusted libraries', expectTop1: 'product:trusted-libraries' },
  { q: 'vm vulnerability', expectTop1: 'feature:rhacs/vm-vulnerability-management' },
  { q: 'kata', expectInTop5: 'product:sandboxed-containers' },
  { q: 'rbac', expectInTop5: 'feature:ocp/rbac-access-control' },
  { q: 'networkpolicy', expectInTop5: 'feature:ocp/admin-network-policy' },
  { q: 'service account', expectInTop5: 'feature:ocp/bound-sa-tokens' },
  { q: 'selinux', expectFeatureInTop3: 'feature:ocp/rhcos-immutable-os' },
  { q: 'service-ca', expectInTop5: 'feature:ocp/service-ca-certificates' },
  { q: 'siem', expectFeatureInTop3: 'feature:openshift-logging/log-forwarding', expectHigherThan: ['feature:openshift-logging/log-forwarding', 'feature:rhacs/siem-notifiers'] },
  { q: 'sso', expectFeatureInTop3: 'feature:ocp/federated-oauth' },
  { q: 'patching', expectFeatureInTop3: 'feature:ocp/update-channels', forbidTop5: ['control:nist-800-53-r5:SC-21'] },
  { q: 'cluster-admin', expectFeatureInTop3: 'feature:ocp/rbac-access-control', expectHigherThan: ['feature:ocp/rbac-access-control', 'feature:ocp/admin-network-policy'] },
  { q: 'network policy', expectHigherThan: ['feature:ocp/admin-network-policy', 'feature:rhacs/network-graph'] },
  { q: 'airgap', expectInTop5: 'feature:ocp/disconnected-oc-mirror', expectHigherThan: ['feature:ocp/disconnected-oc-mirror', 'feature:quay/disconnected-mirroring'] },
  { q: 'air-gap', expectInTop5: 'feature:ocp/disconnected-oc-mirror', expectHigherThan: ['feature:ocp/disconnected-oc-mirror', 'feature:quay/disconnected-mirroring'] },
  { q: 'fedramp', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'vm', expectTop1: 'product:openshift-virtualization' },
  { q: 'virtual machine', expectTop1: 'product:openshift-virtualization', expectHigherThan: ['feature:openshift-virtualization/vm-security-isolation', 'feature:rhacs/vm-vulnerability-management'] },
  { q: 'offline', expectHigherThan: ['feature:ocp/disconnected-oc-mirror', 'feature:rhacs/offline-mode'] },
  { q: 'kms', expectInTop5: 'feature:ocp/etcd-encryption' },
  { q: 'malware', expectTop1: 'question:threat-detection-and-forensics/what-is-container-runtime-security' },
  { q: 'soc', forbidTop5: ['control:cis-controls-v8:14.2', 'control:nist-800-53-r5:AT-2(3)'] },
  { q: 'ingress', expectHigherThan: ['feature:ocp/tls-security-profiles', 'product:connectivity-link'], forbidTop3: ['news:pqc-lattice-papers-and-rsa-rumor', 'feature:sandboxed-containers/agent-sandbox'] },
  { q: 'trustify', expectTop1: 'product:tpa' },
  { q: 'osc', expectTop1: 'product:sandboxed-containers' },
  { q: 'ossm', expectTop1: 'product:service-mesh' },
  { q: 'argocd', expectTop1: 'product:gitops' },
  { q: 'fio', expectTop1: 'product:file-integrity-operator' },
  { q: 'cnv', expectTop1: 'product:openshift-virtualization' },
  { q: 'enterprise contract', expectTop1: 'product:conforma' },
  { q: 'pqc', expectFeatureInTop3: 'feature:ocp/pqc-hybrid-tls', expectHigherThan: ['feature:ocp/pqc-hybrid-tls', 'feature:rhcs/pqc-ca-signing'] },
  { q: 'signature verification', expectHigherThan: ['feature:ocp/cluster-image-policy', 'feature:rhacs/signature-verification'] },
  { q: 'mirroring', expectInTop3: 'feature:ocp/disconnected-oc-mirror', expectHigherThan: ['feature:ocp/disconnected-oc-mirror', 'feature:quay/disconnected-mirroring'] },
  { q: 'mirror registry', expectInTop3: 'feature:ocp/disconnected-oc-mirror', expectHigherThan: ['feature:ocp/disconnected-oc-mirror', 'feature:quay/disconnected-mirroring'] },
  { q: 'admission controller', expectHigherThan: ['feature:ocp/validating-admission-policy', 'feature:rhacs/admission-controller'] },
  { q: 'anp', expectInTop3: 'feature:ocp/admin-network-policy' },
  { q: 'soc2', expectTop1: 'term:soc-2-and-iso-27001' },
  { q: 'openshift 5', expectInTop3: 'release:ocp:5.0' },
  { q: 'rhacs 5', expectTop1: 'release:rhacs:5.0' },
  { q: 'rhacm 5', expectInTop3: 'release:acm:5.0' },
  { q: 'peer pods', expectInTop3: 'product:sandboxed-containers' },
  { q: 'openshift virtualization 5.0', expectTop1: 'product:openshift-virtualization' },
  { q: 'vector', forbidTop5: ['regulation:gb/ncsc-caf'] },
  { q: 'how do we secure vms', expectInTop5: 'feature:openshift-virtualization/vm-security-isolation' },
  { q: 'how do we connect to siem', expectTop1: 'question:threat-detection-and-forensics/alerts-to-soc-siem' },
  { q: 'how do we patch nodes', expectTop1: 'question:vulnerability-management/nodes-and-os-under-cluster' },
  { q: 'how does openshift do rbac', expectInTop5: 'feature:ocp/rbac-access-control' },
  { q: 'audit logs', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'how does openshift secure containers', expectTop1: 'question:platform-hardening/stop-containers-running-as-root' },
  { q: 'vms', expectTop1: 'product:openshift-virtualization' },
  { q: 'does openshift include a registry', expectInTop5: 'product:quay' },
  { q: 'private registry', expectInTop5: 'product:quay' },
  { q: 'security context', expectTop1: 'feature:ocp/scc-restricted', expectHigherThan: ['feature:ocp/scc-restricted', 'question:ai-and-model-security/secure-mcp-servers-and-gateways'] },
  { q: 'how do we isolate namespaces', expectTop1: 'question:segmentation-and-isolation/what-is-kubernetes-segmentation-layers' },
  { q: 'does openshift include vulnerability scanning', expectInTop3: 'question:vulnerability-management/vulnerabilities-right-now' },
  { q: 'where are secrets stored', expectTop1: 'question:secrets-and-certificates/are-secrets-actually-encrypted' },
  { q: 'how do we secure ai agents', expectTop1: 'question:ai-and-model-security/sandbox-autonomous-ai-agents-openshell' },
  { q: 'how to monitor network traffic', expectTop1: 'question:visibility-and-inventory/what-talks-to-what' },
  { q: 'does openshift replace splunk', expectTop1: 'question:threat-detection-and-forensics/alerts-to-soc-siem' },
  { q: 'CNTR-OS', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'BES', expectTop1: 'framework:nerc-cip' },
  { q: 'how do we isolate tenants', expectTop1: 'question:segmentation-and-isolation/hard-network-separation-tenants' },
  { q: 'how do we sign images', expectTop1: 'question:software-supply-chain/prove-image-not-tampered' },
  { q: 'rbac lab', expectTop1: 'lab:rbac-built-in-roles' },
  { q: 'secrets lab', expectInTop3: 'lab:managing-secrets-right-way' },
  { q: 'networkpolicy lab', expectInTop3: 'lab:network-policies-pod-segmentation' },
  { q: 'ai demo', expectInTop3: 'demo:ai-agent-sandbox-and-mcp-walkthrough' },
  { q: 'rbac demo', expectTop1: 'demo:rbac-default-roles' },
  { q: 'scc demo', expectTop1: 'demo:scc-non-root' },
  { q: 'sigstore demo', expectTop1: 'demo:sigstore-sign-and-verify-admission' },
  { q: 'A.8.9', expectTop1: 'control:iso-27001-2022:A.8.9' },
  { q: 'IA-2', expectTop1: 'control:nist-800-53-r5:IA-2' },
  { q: 'SI-2', expectTop1: 'control:nist-800-53-r5:SI-2' },
  { q: 'SI-4', expectTop1: 'control:nist-800-53-r5:SI-4' },
  { q: 'CIP-015-1', expectTop1: 'control:nerc-cip:CIP-015-1' },
  { q: 'NERC CIP-015-1', expectTop1: 'control:nerc-cip:CIP-015-1' },
  { q: 'NERC CIP-002-5.1a', expectTop1: 'control:nerc-cip:CIP-002-5.1a' },
  { q: 'CIS v8 8.1', expectTop1: 'control:cis-controls-v8:8.1' },
  { q: 'networkpolicy demo', expectTop1: 'demo:acs-network-policy-generation' },
  { q: 'Req 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'PCI Req 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'PCI Requirement 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'ISO Clause A.8.13', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'CIS Safeguard 10.6', expectTop1: 'control:cis-controls-v8:10.6' },
  { q: 'STIG Rule CNTR-OS-000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'STIG 000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'DISA STIG 000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'Req 99.9', expectZero: true },
  { q: 'STIG 999999', expectZero: true },
  { q: 'CIS 1.8 5.2.10', expectTop1: 'control:cis-ocp:5.2.10' },
  { q: 'CIS v1.8 5.2.10', expectTop1: 'control:cis-ocp:5.2.10' },
  { q: 'do we need a siem', expectInTop3: 'feature:openshift-logging/log-forwarding' },
  { q: 'do we need quay', expectTop1: 'product:quay' },
  { q: 'do we need service mesh', expectTop1: 'product:service-mesh' },
  { q: 'do we still need a firewall', expectTop1: 'feature:ocp/egress-controls', expectInTop3: 'control:pci-dss-4:1.2' },
  { q: 'Layer-7 WAF', expectTop1: 'capability:l7-service-authorization', expectInTop3: 'control:cis-controls-v8:13.10' },
  { q: 'NIS-2 compliance', expectTop1: 'regulation:eu/nis2' },
  { q: 'CIS 1.8 audit', expectInTop3: 'control:cis-ocp:3.2.1' },
  { q: 'PCI DSS 4.0 encryption', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'how do we meet nis2', expectTop1: 'regulation:eu/nis2' },
  { q: 'how does openshift help with iso 27001', expectInTop3: 'framework:iso-27001-2022' },
  { q: 'how to pass pci dss 4', expectInTop3: 'framework:pci-dss-4' },
  { q: 'soc 2 compliance', expectInTop3: 'term:soc-2-and-iso-27001' },
  { q: 'NIST Control SC-7', expectTop1: 'control:nist-800-53-r5:SC-7' },
  { q: 'ISO Control A.8.13', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'Rule 000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'Rule 999999', expectZero: true },
  { q: 'GDPR Art 32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR Article 32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'DORA Art 19', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article 19', expectTop1: 'regulation:eu/dora' },
  { q: 'GDPR Art 999', expectZero: true },
  { q: 'HIPAA compliance', expectTop1: 'regulation:us/hipaa' },
  { q: 'DORA compliance', expectInTop3: 'regulation:eu/dora' },
  { q: 'how do we handle air gapped', expectInTop3: 'feature:ocp/disconnected-oc-mirror' },
  { q: 'PCI-DSS 4.0 audit', expectTop1: 'control:pci-dss-4:10.2' },
  { q: 'PCI-DSS v4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'CIS Benchmark 1.8 audit', expectTop1: 'control:cis-ocp:3.2.1' },
  { q: 'NCSC CAF 4.0', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'CAF 4.0', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'how do we pass cis benchmark', expectInTop3: 'framework:cis-ocp' },
  { q: 'how do we comply with iso 27001', expectInTop3: 'framework:iso-27001-2022' },
  { q: 'airgapped', expectInTop5: 'feature:ocp/disconnected-oc-mirror' },
  { q: 'Control 3.5', expectTop1: 'control:pci-dss-4:3.5', forbidTop5: ['release:openshift-ai:3.5', 'release:service-mesh:3.5'] },
  { q: '2-2-3-1', expectZero: true },
  { q: '1-1-1-1', expectZero: true },
  { q: 'Control 4.0.1', expectZero: true },
  { q: 'Control 1.8', expectZero: true },
  { q: 'Control 4.0', expectZero: true },
  { q: 'Control 8.1', expectTop1: 'control:cis-controls-v8:8.1', forbidTop5: ['framework:cis-controls-v8', 'control:cis-controls-v8:1.1'] },
  { q: 'PCI 15', expectZero: true },
  { q: 'PCI 32', expectZero: true },
  { q: 'ISO 30', expectZero: true },
  { q: 'STIG 21', expectZero: true },
  { q: 'NIS-99', expectZero: true },
  { q: 'PCI-DSS v4.0 Req 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'PCI-DSS v4.0 audit', expectTop1: 'control:pci-dss-4:10.2' },
  { q: 'CIS OpenShift Benchmark 1.8 audit', expectTop1: 'control:cis-ocp:3.2.1' },
  { q: 'CIS Controls 8.1', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS OpenShift 5.0', expectTop1: 'framework:cis-ocp', forbidTop5: ['release:openshift-ai:3.6'] },
  { q: 'OpenShift 5.0 CIS', expectTop1: 'framework:cis-ocp', forbidTop5: ['release:openshift-ai:3.6'] },
  { q: 'OpenShift 5.0 PCI', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 5.0 STIG', expectInTop3: 'framework:disa-stig-ocp' },
  { q: 'CIS Safeguard 8.1', expectTop1: 'control:cis-controls-v8:8.1' },
  { q: 'CIS Safeguard 8.2', expectTop1: 'control:cis-controls-v8:8.2' },
  { q: 'CIS Control 8.12', expectTop1: 'control:cis-controls-v8:8.12' },
  { q: 'CIS Safeguard 1.8', expectZero: true },
  { q: 'CIS Control 1.8', expectZero: true },
  { q: 'PCI 4.2', expectTop1: 'control:pci-dss-4:4.2' },
  { q: 'CIS OpenShift 9.9.9', expectZero: true },
  { q: 'CIS OpenShift 1.1', expectZero: true },
  { q: 'CIS OCP 5.99', expectZero: true },
  { q: 'CIS Compliance 9.9', expectZero: true },
  { q: 'PCI 12', expectZero: true },
  { q: 'PCI Req 4', expectZero: true },
  { q: 'CIS 7', expectZero: true },
  { q: 'STIG 140', expectZero: true },
  { q: 'NIST 53', expectZero: true },
  { q: 'NERC 6', expectZero: true },
  { q: 'How do we meet CIS on OpenShift 5.0?', expectTop1: 'framework:cis-ocp' },
  { q: 'How does OpenShift 5.0 help with CIS?', expectTop1: 'framework:cis-ocp' },
  { q: 'How does RHACS 4.8 help with PCI?', expectInTop3: 'question:compliance-and-audit/compliance-operator-vs-rhacs-compliance' },
  { q: 'how does CVE-2021-44228 affect us', expectInTop3: 'cve:CVE-2021-44228' },
  { q: 'is OpenShift vulnerable to CVE-2024-21626', expectInTop3: 'cve:CVE-2024-21626' },
  { q: 'CVE-2026-31431 rule', expectInTop3: 'cve:CVE-2026-31431' },
  { q: 'how does CVE-2026-31431 affect us', expectInTop3: 'cve:CVE-2026-31431' },
  { q: 'VEX for CVE-2021-44228', expectInTop3: 'cve:CVE-2021-44228' },
  { q: 'does RHACS detect CVE-2024-21626?', expectInTop3: 'cve:CVE-2024-21626' },
  { q: 'CIS RHACS 4.8', expectInTop3: 'question:compliance-and-audit/compliance-operator-vs-rhacs-compliance' },
  { q: 'CIS ACM 2.17', expectInTop5: 'product:acm' },
  { q: "What's 5.0 CIS", expectZero: true },
  { q: '5.0 CIS', expectZero: true },
  { q: 'OCP 5.0 DORA', expectInTop3: 'regulation:eu/dora' },
  { q: 'RHACS 4.8 HIPAA', expectInTop3: 'regulation:us/hipaa' },
  { q: 'RHACS 4.8', expectTop1: 'product:rhacs' },
  { q: 'OpenShift 4.18', expectTop1: 'product:ocp' },
  { q: 'Annex A 99.9', expectZero: true },
  { q: 'CIS 8', expectTop1: 'framework:cis-controls-v8' },
  { q: 'NIST 1', expectZero: true },
  { q: 'NIST 2', expectZero: true },
  { q: 'NIST 7', expectZero: true },
  { q: 'CIS 1.0', expectZero: true },
  { q: 'CIS OpenShift 3.5', expectZero: true },
  { q: 'PCI 4.11', expectZero: true },
  { q: 'NIST 1.3', expectZero: true },
  { q: 'STIG 1.2', expectZero: true },
  { q: 'ISO 3.6', expectZero: true },
  { q: 'Day-1 installation', expectInTop5: 'question:platform-hardening/platform-hardening-limits-hypervisor' },
  { q: 'ISO-27001 encryption', expectInTop3: 'question:secrets-and-certificates/prove-secrets-and-cert-controls-auditor' },
  { q: 'how do we enable FIPS 140-3', expectTop1: 'term:fips-140-3' },
  { q: 'FIPS 140-3 PCI', expectInTop5: 'feature:ocp/fips-mode' },
  { q: 'SOC 2 Type 2', expectInTop5: 'term:soc-2-and-iso-27001' },
  { q: 'OpenShift 5.0 DORA', expectInTop3: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0 CRA', expectInTop3: 'regulation:eu/cra' },
  { q: 'OpenShift AI 3.6 EU AI Act', expectInTop3: 'regulation:eu/eu-ai-act' },
  { q: 'RHACS 4.8 DORA', expectInTop3: 'regulation:eu/dora' },
  { q: 'OpenShift 4.16', expectTop1: 'product:ocp' },
  { q: 'Compliance Operator 1.5', expectTop1: 'product:compliance-operator' },
  { q: 'OpenShift 5 DORA', expectInTop3: 'regulation:eu/dora' },
  { q: 'OpenShift 5 CIS', expectTop1: 'framework:cis-ocp' },
  { q: 'RHACS 5 HIPAA', expectInTop3: 'regulation:us/hipaa' },
  { q: 'iso-27001-2022', expectTop1: 'framework:iso-27001-2022' },
  { q: 'NIST SP 800-190', expectTop1: 'resource:nist-sp-800-190' },
  { q: 'Annex A 5.1', expectTop1: 'control:iso-27001-2022:A.5.1' },
  { q: 'ISO 27001 8.20', expectTop1: 'control:iso-27001-2022:A.8.20' },
  { q: 'Layer-4 load balancer', forbidTop5: ['framework:pci-dss-4'] },
  { q: 'DISA STIG V9R9', expectZero: true },
  { q: 'NIST 800-53 Rev 99', expectZero: true },
  { q: 'ISO 27001:2099', expectZero: true },
  { q: 'ISO27001 3.6', expectZero: true },
  { q: 'OpenShift AI 3.6 DORA', expectTop1: 'regulation:eu/dora', forbidTop5: ['regulation:eu/eu-ai-act', 'framework:cis-ocp'] },
  { q: 'OpenShift 5.0 IT-Grundschutz', expectTop1: 'regulation:de/bsi-grundschutz' },
  { q: 'OpenShift 5.0 EU Cloud Sovereignty', expectTop1: 'regulation:eu/eu-cloud-sovereignty' },
  { q: 'NIA 2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'Qatar NIA 2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'how does CVE-2025-99999 affect us', expectZero: true },
  { q: 'Tier-4 data center', forbidBestControl: true },
  { q: 'Tier-1 bank', forbidBestControl: true },
  { q: 'Tier-2 storage', forbidBestControl: true },
  { q: 'NIST 800-53 Rev 6', expectZero: true },
  { q: 'NIST 800-53 Rev 3', expectZero: true },
  { q: 'NIST SP 800-53 Rev 6', expectZero: true },
  { q: 'NIST 800-53 Rev 4 AC-2', expectZero: true },
  { q: 'PCI DSS v4 1.2', expectTop1: 'control:pci-dss-4:1.2' },
  { q: 'PCI v4 1.2', expectTop1: 'control:pci-dss-4:1.2' },
  { q: 'OpenShift 5.0 PCI DSS v4', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 5.0 SP 800-53', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 SP 800-53 Rev 5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST 800-53A', expectZero: true },
  { q: 'NIST 800-53B', expectZero: true },
  { q: 'SP 800-53A', expectZero: true },
  { q: 'ISO 27001A', expectZero: true },
  { q: 'PCI 4a', expectZero: true },
  { q: 'CIS 8a', expectZero: true },
  { q: 'CIS 1.8a', expectZero: true },
  { q: 'HTTP-2 ingress', expectInTop5: 'feature:ocp/tls-security-profiles' },
  { q: 'RFC-5280 certificate', expectInTop5: 'feature:ocp/service-ca-certificates' },
  { q: 'OpenShift 5.0 SOC 2 Type 2', expectTop1: 'term:soc-2-and-iso-27001', forbidTop5: ['release:lightspeed:2.0'] },
  { q: 'OpenShift 5.0 SOC 2', expectTop1: 'term:soc-2-and-iso-27001', forbidTop5: ['release:lightspeed:2.0'] },
  { q: 'RHACS 5.0 SOC 2', expectTop1: 'term:soc-2-and-iso-27001', forbidTop5: ['release:lightspeed:2.0'] },
  { q: 'OpenShift 5.0 NIST SP 800-190', expectTop1: 'resource:nist-sp-800-190', forbidTop5: ['framework:nist-800-53-r5'] },
  { q: 'OpenShift 5.0 SP 800-190', expectTop1: 'resource:nist-sp-800-190', forbidTop5: ['framework:nist-800-53-r5'] },
  { q: 'OpenShift 5.0 CAF v4', expectTop1: 'regulation:gb/ncsc-caf', forbidTop5: ['product:openshift-logging'] },
  { q: 'RHACS 5.0 CAF v4', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'OpenShift 5.0 SOC 2 Type 1', expectTop1: 'term:soc-2-and-iso-27001', forbidTop5: ['question:threat-detection-and-forensics/alerts-to-soc-siem'] },
  { q: 'SOC 2 Type 1', expectTop1: 'term:soc-2-and-iso-27001', forbidTop5: ['question:threat-detection-and-forensics/alerts-to-soc-siem'] },
  { q: 'NIST 800-53 Revision 5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift 5.0 NIST 800-53 Revision 5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIS 1', expectZero: true },
  { q: 'NIS 3', expectZero: true },
  { q: 'OpenShift 5.0 NIS 1', expectZero: true },
  { q: 'OCP-4', expectTop1: 'product:ocp' },
  { q: 'OCP-5', expectInTop3: 'release:ocp:5.0' },
  { q: 'ACS-5', expectInTop3: 'release:rhacs:5.0' },
  { q: 'ACM-5', expectInTop3: 'release:acm:5.0' },
  { q: 'RHACS 5.0 FIPS 140-3', expectTop1: 'term:fips-140-3', forbidTop5: ['release:rhacs:5.0'] },
  { q: 'RHACS 5.0 FIPS 140-2', expectTop1: 'feature:ocp/fips-mode' },
  { q: 'RSA-2048 encryption', expectInTop5: 'news:pqc-lattice-papers-and-rsa-rumor' },
  { q: 'Rev 4 AC-4', expectZero: true },
  { q: 'Rev 2 AC-2', expectZero: true },
  { q: 'Revision 2 AC-2', expectZero: true },
  { q: 'SOC 2 Type III', expectZero: true },
  { q: 'SOC 2 Type IV', expectZero: true },
  { q: 'SOC 5', expectZero: true },
  { q: 'SOC 99', expectZero: true },
  { q: 'ISO 27001:2023', expectZero: true },
  { q: 'NIS 4', expectZero: true },
  { q: 'NIS 14', expectZero: true },
  { q: 'NIST 800-53 rev5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53 rev5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'HTTP-1.1 ingress', expectInTop5: 'feature:ocp/tls-security-profiles', forbidTop5: ['control:cis-controls-v8:1.1'] },
  { q: 'Rev 1', expectZero: true },
  { q: 'Rev 6', expectZero: true },
  { q: 'Rev 99', expectZero: true },
  { q: 'Revision 6', expectZero: true },
  { q: 'Rev6', expectZero: true },
  { q: 'OpenShift 5.0 Rev 6', expectZero: true },
  { q: 'ISO 27001 2023', expectZero: true },
  { q: 'OpenShift 5.0 ISO 27001 2022', expectTop1: 'framework:iso-27001-2022' },
  { q: 'OpenShift 5.0 NIS1', expectZero: true },
  { q: 'OpenShift 5.0 SOC3', expectZero: true },
  { q: 'OpenShift 5.0 PCI4a', expectZero: true },
  { q: 'OpenShift 5.0 CIS8a', expectZero: true },
  { q: 'OpenShift 5.0 ISO27001A', expectZero: true },
  { q: 'OpenShift 5.0 SP800-53A', expectZero: true },
  { q: 'SP800-53', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 SP800-53', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 SP800-190', expectTop1: 'resource:nist-sp-800-190', forbidTop5: ['framework:nist-800-53-r5'] },
  { q: 'Level-0', forbidBestControl: true },
  { q: 'Level-5', forbidBestControl: true },
  { q: 'Level-8', forbidBestControl: true },
  { q: '3-tier architecture', forbidTop5: ['control:nerc-cip:CIP-011-3'] },
  { q: '30-day patch', forbidTop5: ['control:nist-800-53-r5:PM-30'] },
  { q: 'SSH-2 bastion', expectInTop5: 'cve:CVE-2024-6387' },
  { q: 'Red Hat Advanced Cluster Security for Kubernetes 5.0 DORA', expectTop1: 'regulation:eu/dora', forbidTop5: ['product:acm'] },
  { q: 'Red Hat build of Keycloak 26.6 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Red Hat Connectivity Link (Kuadrant) 1.5 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Red Hat Advanced Developer Suite — Software Supply Chain 1.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'cert-manager Operator for Red Hat OpenShift 1.0 CIS v8', expectTop1: 'framework:cis-controls-v8', forbidTop5: ['framework:cis-ocp'] },
  { q: 'Trustee 1.0 PCI DSS', expectTop1: 'framework:pci-dss-4', forbidTop5: ['control:pci-dss-4:1.4'] },
  { q: 'Trustee 1.0 CIS v8', expectTop1: 'framework:cis-controls-v8', forbidTop5: ['control:cis-controls-v8:4.9'] },
  { q: 'Trustee PCI DSS', expectInTop3: 'framework:pci-dss-4', forbidTop5: ['control:pci-dss-4:1.4'] },
  { q: 'NIST CS-1', expectZero: true },
  { q: 'PCI DA-1', expectZero: true },
  { q: 'CIS VM-1', expectZero: true },
  { q: 'OpenShift 5.0 CIS Critical Security Controls v8.1', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift 5.0 CIS Red Hat OpenShift Benchmark 1.8', expectTop1: 'framework:cis-ocp' },
  { q: 'OpenShift 5.0 NIS2 Directive (EU 2022/2555)', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift 5.0 CIS 1.2.1', expectTop1: 'control:cis-ocp:1.2.1' },
  { q: 'OpenShift 5.0 STIG 000010', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000010' },
  { q: 'OpenShift 5.0 CNTR-OS-000010', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000010' },
  { q: 'Node-1', forbidBestControl: true },
  { q: 'Site-1', forbidBestControl: true },
  { q: 'SRG-APP-999999', expectZero: true },
  { q: 'SRG-POD-000001', expectZero: true },
  { q: 'CNTR-APP-999999', expectZero: true },
  { q: 'NIST APP-1', expectZero: true },
  { q: 'CIS APP-1', expectZero: true },
  { q: 'OpenShift 5.0 CIS 5.3.2', expectTop1: 'control:cis-ocp:5.3.2' },
  { q: 'Red Hat Advanced Cluster Security for Kubernetes (RHACS) 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0 CIS Red Hat OpenShift Container Platform Benchmark (v1.8)', expectTop1: 'framework:cis-ocp' },
  { q: 'OpenShift 5.0 DISA STIG for Red Hat OpenShift (V2R6)', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'OpenShift 5.0 HIPAA Security Rule (45 CFR Part 164, Subpart C)', expectTop1: 'regulation:us/hipaa' },
  { q: 'OpenShift 5.0 Qatar National Information Assurance (NIA) Standard v2.1 (NIAS v2.1)', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'OpenShift 5.0 NERC CIP Reliability Standards (CIP-002-5.1a–CIP-015-1)', expectTop1: 'framework:nerc-cip' },
  { q: 'OpenShift 5.0 PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift 5.0 NIST AC-4', expectTop1: 'control:nist-800-53-r5:AC-4' },
  { q: 'RHACS 5.0 PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'Trustee CIS v8', expectTop1: 'framework:cis-controls-v8', forbidTop5: ['framework:cis-ocp'] },
  { q: 'compliance-operator CIS v8', expectTop1: 'framework:cis-controls-v8', forbidTop5: ['framework:cis-ocp'] },
  { q: 'cert-manager NIS2', expectTop1: 'regulation:eu/nis2' },
  { q: 'PCI DSS v1', expectZero: true },
  { q: 'CIS v1', expectZero: true },
  { q: '5.0 NIST', expectZero: true },
  { q: '5.0 DORA', expectZero: true },
  { q: 'arm-64', expectInTop5: 'feature:ocp/fips-mode' },
  { q: 'OpenShift PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'RHACS PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift NIST AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift CIS v8 8.1', expectTop1: 'control:cis-controls-v8:8.1' },
  { q: 'OpenShift ISO 27001:2022 A.8.24', expectTop1: 'control:iso-27001-2022:A.8.24' },
  { q: 'OpenShift NERC CIP-007-6', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'RHACS CIS 5.3.2', expectTop1: 'control:cis-ocp:5.3.2' },
  { q: 'OpenShift AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'How does OpenShift meet PCI 6.3?', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'How do we comply with NIST AC-2 on OpenShift?', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'How does RHACS help with PCI 6.3?', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift PCI 99.9', expectZero: true },
  { q: 'OpenShift GDPR Art 32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'OpenShift 5.0 GDPR Art 32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'OpenShift 5.0 GDPR Article 32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'How does OpenShift 5.0 help with GDPR Art 32?', expectTop1: 'regulation:eu/gdpr' },
  { q: 'OpenShift DORA Art 19', expectTop1: 'regulation:eu/dora' },
  { q: 'RHACS 5.0 DORA Art 19', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0 GDPR Art 999', expectZero: true },
  { q: "What's 5.0 NIST", expectZero: true },
  { q: "What's 5.0 DORA", expectZero: true },
  { q: "What's 5.0 CRA", expectZero: true },
  { q: 'What is 5.0 NIST', expectZero: true },
  { q: 'What is 5.0 DORA', expectZero: true },
  { q: 'How is 5.0 DORA', expectZero: true },
  { q: 'What is 3.6 ISO', expectZero: true },
  { q: 'OpenShift 4.21 SCC', expectInTop5: 'feature:ocp/scc-restricted' },
  { q: 'OpenShift 4.21 TLS', expectInTop5: 'feature:ocp/tls-security-profiles' },
  { q: 'OpenShift 4.20 mirroring', expectInTop5: 'feature:ocp/disconnected-oc-mirror' },
  { q: 'OpenShift 4.22 RBAC', expectInTop5: 'feature:ocp/rbac-access-control' },
  { q: 'DISA STIG OpenShift 1.1', expectZero: true },
  { q: 'DISA STIG for OpenShift 99', expectZero: true },
  { q: 'DISA STIG for Red Hat OpenShift 99', expectZero: true },
  { q: 'STIG OCP 1.1', expectZero: true },
  { q: 'CIS Benchmark OpenShift 1.1', expectZero: true },
  { q: 'CIS Benchmark OpenShift 99', expectZero: true },
  { q: 'CIS Benchmark for Red Hat OpenShift 1.1', expectZero: true },
  { q: 'PCI OpenShift 1.1', expectZero: true },
  { q: 'NIST OpenShift 1.1', expectZero: true },
  { q: 'ISO OpenShift 1.1', expectZero: true },
  { q: 'NERC CIP OpenShift 1.1', expectZero: true },
  { q: 'requirements OpenShift 99', expectZero: true },
  { q: 'PCI 6.3.', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'CIS 1.1.', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS 1.1.1.', expectTop1: 'control:cis-ocp:1.1.1' },
  { q: 'ISO A.5.15.', expectTop1: 'control:iso-27001-2022:A.5.15' },
  { q: 'CNTR-OS-000010.', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000010' },
  { q: 'GDPR Art 32.', expectTop1: 'regulation:eu/gdpr' },
  { q: 'NIST AC-2(2).', expectZero: true },
  { q: 'OpenShift Cyber Resilience Act', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift 5.0 Cyber Resilience Act', expectTop1: 'regulation:eu/cra' },
  { q: 'RHACS 5.0 Cyber Resilience Act', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift nist-800-53-r5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 nist-800-53-r5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift pci-dss-4', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift cis-controls-v8', expectTop1: 'framework:cis-controls-v8' },
  { q: 'RHACS cis-controls-v8', expectTop1: 'framework:cis-controls-v8' },
  { q: '5.0? NIST', expectZero: true },
  { q: '5.0, NIST', expectZero: true },
  { q: '(5.0) NIST', expectZero: true },
  { q: '5.0: DORA', expectZero: true },
  { q: 'How does OpenShift support PCI 6.3?', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'How does OpenShift address PCI 6.3?', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'Does OpenShift cover NIST AC-2?', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift helps with PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'Can OpenShift 5.0 address GDPR Article 32?', expectTop1: 'regulation:eu/gdpr' },
  { q: 'Does RHACS 5.0 cover DORA Art 19?', expectTop1: 'regulation:eu/dora' },
  { q: 'Does OpenShift support STIG?', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'Does OpenShift support DISA STIG?', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'Does OpenShift 5.0 support STIG?', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'Does OpenShift address CIS?', expectInTop3: 'framework:cis-ocp' },
  { q: 'Does OpenShift 5.0 address CIS?', expectInTop3: 'framework:cis-ocp' },
  { q: 'Does OpenShift address CIS Benchmark?', expectTop1: 'framework:cis-ocp' },
  { q: 'ocp?', expectTop1: 'product:ocp', forbidBestControl: true },
  { q: 'ocp.', expectTop1: 'product:ocp', forbidBestControl: true },
  { q: 'What is OCP?', expectTop1: 'product:ocp', forbidBestControl: true },
  { q: 'OpenShift?', expectTop1: 'product:ocp' },
  { q: 'What is OpenShift?', expectTop1: 'product:ocp' },
  { q: 'vm?', expectTop1: 'product:openshift-virtualization' },
  { q: 'Trustify?', expectTop1: 'product:tpa' },
  { q: 'BES?', expectTop1: 'framework:nerc-cip' },
  { q: 'NIST 800-53 OpenShift 99', expectZero: true },
  { q: 'NIST SP 800-53 OpenShift 99', expectZero: true },
  { q: 'NIST 800-53 Rev 5 OpenShift 99', expectZero: true },
  { q: 'NIST 800-53 OpenShift 1.1', expectZero: true },
  { q: 'PCI DSS 4.0 OpenShift 99', expectZero: true },
  { q: 'PCI-DSS 4.0 OpenShift 1.1', expectZero: true },
  { q: 'ISO/IEC 27001 OpenShift 99', expectZero: true },
  { q: 'ISO 27001:2022 OpenShift 1.1', expectZero: true },
  { q: 'DISA STIG V2R6 OpenShift 99', expectZero: true },
  { q: 'DISA STIG V2R6 OpenShift 1.1', expectZero: true },
  { q: 'CIS Controls v8 OpenShift 99', expectZero: true },
  { q: 'CIS Benchmark 1.8 OpenShift 99', expectZero: true },
  { q: 'HIPAA OpenShift 99', expectZero: true },
  { q: 'DORA OpenShift 99', expectZero: true },
  { q: 'GDPR OpenShift 99', expectZero: true },
  { q: 'OpenShift CIS Controls 8.1', expectInTop3: 'control:cis-controls-v8:8.1' },
  { q: 'RHACS CIS 8.1', expectInTop3: 'control:cis-controls-v8:8.1' },
  { q: 'OpenShift 5.0 CIS 8.1', expectInTop3: 'control:cis-controls-v8:8.1' },
  { q: 'Does OpenShift support CIS Controls 8.1?', expectInTop3: 'control:cis-controls-v8:8.1' },
  { q: "What's OCP?", expectTop1: 'product:ocp', forbidBestControl: true },
  { q: "What's OpenShift?", expectTop1: 'product:ocp' },
  { q: "What's RHACS?", expectTop1: 'product:rhacs' },
  { q: "What's VM?", expectTop1: 'product:openshift-virtualization' },
  { q: "What's PCI?", expectInTop3: 'framework:pci-dss-4' },
  { q: "What's DORA?", expectInTop3: 'regulation:eu/dora' },
  { q: "What's SCC?", expectInTop3: 'term:scc', expectInTop5: 'feature:ocp/scc-restricted' },
  { q: "What's new in OpenShift 5.0", expectTop1: 'release:ocp:5.0' },
  { q: 'EU AI Act OpenShift 99', expectZero: true },
  { q: 'EU Cloud Sovereignty OpenShift 99', expectZero: true },
  { q: 'Cyber Resilience Act OpenShift 99', expectZero: true },
  { q: 'IT-Grundschutz OpenShift 99', expectZero: true },
  { q: 'NESA OpenShift 99', expectZero: true },
  { q: 'NIAS OpenShift 99', expectZero: true },
  { q: 'FedRAMP OpenShift 99', expectZero: true },
  { q: 'FIPS 140-3 OpenShift 99', expectZero: true },
  { q: 'Node-1?', forbidBestControl: true },
  { q: 'Level-0?', forbidBestControl: true },
  { q: 'Level-8?', forbidBestControl: true },
  { q: 'Level-5?', forbidBestControl: true, forbidTop5: ['control:nist-800-53-r5:IA-5'] },
  { q: 'Trusted Libraries CIS v8 8.1', expectTop1: 'control:cis-controls-v8:8.1' },
  { q: 'How does Trusted Libraries help with CIS v8 8.1?', expectTop1: 'control:cis-controls-v8:8.1' },
  { q: 'CIS Lightwell 2026', expectInTop3: 'framework:cis-ocp' },
  { q: 'How do we comply with PCI DSS on Lightwell 2026?', expectInTop3: 'framework:pci-dss-4' },
  { q: 'How do we comply with DORA on Lightwell 2026?', expectInTop3: 'regulation:eu/dora' },
  { q: 'CIS v8 OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS v8 OCP', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS 8 OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS 8.1 OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS Controls OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS Controls OCP', expectTop1: 'framework:cis-controls-v8' },
  { q: 'How do we comply with PCI DSS on OpenShift 5?', expectInTop3: 'framework:pci-dss-4' },
  { q: 'How do we comply with DORA on OpenShift 5?', expectInTop3: 'regulation:eu/dora' },
  { q: 'How do we comply with PCI 6.3 on OpenShift 5?', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'How do we comply with GDPR Art 32 on OpenShift 5?', expectTop1: 'regulation:eu/gdpr' },
  { q: 'How do we comply with DORA on RHACS 5?', expectInTop3: 'regulation:eu/dora' },
  { q: 'How do we comply with DORA on RHACM 5?', expectInTop3: 'regulation:eu/dora' },
  { q: 'How do we comply with PCI DSS on Trusted Libraries 1?', expectInTop3: 'framework:pci-dss-4' },
  { q: 'EU Artificial Intelligence Act OpenShift 99', expectZero: true },
  { q: 'UAE Information Assurance OpenShift 99', expectZero: true },
  { q: 'Essential Cybersecurity Controls OpenShift 99', expectZero: true },
  { q: 'BES OpenShift 99', expectZero: true },
  { q: 'CNTR-OS OpenShift 99', expectZero: true },
  { q: 'GovAssure OpenShift 99', expectZero: true },
  { q: 'Sovereignty Effectiveness Assurance Level OpenShift 99', expectZero: true },
  { q: 'ePHI OpenShift 99', expectZero: true },
  { q: 'Qatar NCSA OpenShift 99', expectZero: true },
  { q: 'FIPS OpenShift 3.5', expectZero: true },
  { q: 'FIPS OpenShift 1.5', expectZero: true },
  { q: 'FIPS OpenShift 11.0', expectZero: true },
  { q: 'PCI DSS OpenShift 3.5', expectZero: true },
  { q: 'PCI OpenShift 3.5', expectZero: true },
  { q: 'ISO 27001 OpenShift 5.1', expectZero: true },
  { q: 'CIS v8 OpenShift 1.1', expectZero: true },
  { q: 'CIS v8 OpenShift 3.5', expectZero: true },
  { q: 'CIS Controls OpenShift 1.1', expectZero: true },
  { q: 'RHBK 26.6', expectInTop3: 'release:keycloak:26.6' },
  { q: "What's new in RHBK 26.6?", expectTop1: 'release:keycloak:26.6' },
  { q: 'RHOAI 3.5', expectInTop3: 'release:openshift-ai:3.5' },
  { q: "What's new in RHOAI 3.5?", expectTop1: 'release:openshift-ai:3.5' },
  { q: 'OSC 1.14', expectInTop3: 'release:sandboxed-containers:1.14' },
  { q: 'OSSM 3.5', expectInTop3: 'release:service-mesh:3.5' },
  { q: 'Trustify 3.2', expectInTop3: 'release:tpa:3.2' },
  { q: 'HIPAA Security Rule OpenShift 5.0', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule OpenShift 5', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule RHACS 5', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule OpenShift 99', expectZero: true },
  { q: 'Regulation (EU) 2024/2847 OpenShift 5.0', expectTop1: 'regulation:eu/cra' },
  { q: 'How does OpenShift help with Regulation (EU) 2024/2847?', expectTop1: 'regulation:eu/cra' },
  { q: 'How do we comply with Regulation (EU) 2022/2554 on OpenShift 5?', expectTop1: 'regulation:eu/dora' },
  { q: 'How does OpenShift help with Regulation (EU) 2024/1689?', expectTop1: 'regulation:eu/eu-ai-act' },
  { q: 'How does OpenShift help with Regulation (EU) 2016/679?', expectTop1: 'regulation:eu/gdpr' },
  { q: 'How does OpenShift help with Directive (EU) 2022/2555?', expectTop1: 'regulation:eu/nis2' },
  { q: 'UAE Information Assurance Standards workload isolation deployment on OpenShift 99', expectZero: true },
  { q: 'Digital Operational Resilience Act multi-cluster disaster recovery on OpenShift 99', expectZero: true },
  { q: 'General Data Protection Regulation encryption and key management on OpenShift 99', expectZero: true },
  { q: 'CNTR-OS OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'CNTR-OS OpenShift 5.0', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'CNTR-OS on OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'How do we comply with CNTR-OS on OpenShift?', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'CIS OCP 2.1', expectTop1: 'control:cis-ocp:2.1' },
  { q: 'CIS OCP 2.7', expectTop1: 'control:cis-ocp:2.7' },
  { q: 'CIS OpenShift 2.1', expectTop1: 'control:cis-ocp:2.1' },
  { q: 'OpenShift 5.0 CIS OCP 2.1', expectTop1: 'control:cis-ocp:2.1' },
  { q: 'RHACS 5.0 CIS OCP 2.1', expectTop1: 'control:cis-ocp:2.1' },
  { q: 'How do we comply with CIS OCP 2.1 on OpenShift?', expectTop1: 'control:cis-ocp:2.1' },
  { q: 'CIS OCP 1.8 1.1.1', expectTop1: 'control:cis-ocp:1.1.1' },
  { q: 'CIS OpenShift 1.8 5.4.2', expectTop1: 'control:cis-ocp:5.4.2' },
  { q: 'CIS OCP 1.8', expectTop1: 'framework:cis-ocp' },
  { q: 'CIS OpenShift 1.8', expectTop1: 'framework:cis-ocp' },
  { q: 'CIS Controls OpenShift 1.8', expectZero: true },
  { q: 'CIS Controls OpenShift 8.1', expectZero: true },
  { q: 'CIS Controls OpenShift 8', expectZero: true },
  { q: 'cis-ocp OpenShift 8.1', expectZero: true },
  { q: 'cis-ocp OpenShift 1.8', expectZero: true },
  { q: 'OpenShift 99 PCI DSS', expectZero: true },
  { q: 'OpenShift 5.1 ISO 27001', expectZero: true },
  { q: 'OpenShift 3.5 CIS v8', expectZero: true },
  { q: 'OpenShift 99 HIPAA', expectZero: true },
  { q: 'OpenShift 99 DORA', expectZero: true },
  { q: 'OCP 99 PCI DSS', expectZero: true },
  { q: 'How does OpenShift 99 comply with PCI DSS?', expectZero: true },
  { q: 'OpenShift 99 CIS v8 1.1', expectZero: true },
  { q: 'Regulation (EU) 2099/9999', expectZero: true },
  { q: 'Directive (EU) 2099/9999', expectZero: true },
  { q: 'Regulation (EU) 2024/9999', expectZero: true },
  { q: 'HIPAA Security Rule OpenShift 4.18', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule RHACS 4.8', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule OpenShift 164', expectZero: true },
  { q: 'HIPAA Security Rule OpenShift 45', expectZero: true },
  { q: 'CIS OpenShift 8.1', expectZero: true },
  { q: 'CIS OCP 8.1', expectZero: true },
  { q: 'CIS OpenShift 8', expectZero: true },
  { q: 'CIS Benchmark 8.1', expectZero: true },
  { q: 'CIS Controls 1.8', expectZero: true },
  { q: 'CIS Controls v1.8', expectZero: true },
  { q: 'CIS Critical Security Controls 1.8', expectZero: true },
  { q: 'OpenShift 32 GDPR Article 32', expectZero: true },
  { q: 'GDPR Article 32 OpenShift 32', expectZero: true },
  { q: 'OpenShift 19 DORA Article 19', expectZero: true },
  { q: 'OpenShift 2 CRA Article 2', expectZero: true },
  { q: 'Directive (EU) 2022/2554', expectZero: true },
  { q: 'Directive (EU) 2016/679', expectZero: true },
  { q: 'Regulation (EU) 2022/2555', expectZero: true },
  { q: "How's PCI 6.3?", expectTop1: 'control:pci-dss-4:6.3' },
  { q: "Doesn't OpenShift comply with PCI 6.3?", expectTop1: 'control:pci-dss-4:6.3' },
  { q: "How's CIS OCP 2.1?", expectTop1: 'control:cis-ocp:2.1' },
  { q: "Where's GDPR Article 32?", expectTop1: 'regulation:eu/gdpr' },
  { q: "How's RHACS?", expectTop1: 'product:rhacs' },
  { q: "How's DORA?", expectInTop3: 'regulation:eu/dora' },
  { q: "How's OpenShift 5.0?", expectInTop3: 'release:ocp:5.0' },
  { q: 'CIS Benchmark 8', expectZero: true },
  { q: 'CIS Benchmark v8', expectZero: true },
  { q: 'CIS Benchmark v8.1', expectZero: true },
  { q: 'RHACS 32 GDPR Article 32', expectZero: true },
  { q: 'GDPR Article 32 RHACS 32', expectZero: true },
  { q: 'RHACS 19 DORA Article 19', expectZero: true },
  { q: 'RHACS 2025 DORA', expectZero: true },
  { q: 'RHACS 301 DORA', expectZero: true },
  { q: 'Regulation (EU 2022/2555)', expectZero: true },
  { q: 'NIS2 Regulation (EU 2022/2555)', expectZero: true },
  { q: 'NIAS v2.0', expectZero: true },
  { q: 'OpenShift 5.0 Regulation (EU 2016/679)', expectTop1: 'regulation:eu/gdpr' },
  { q: 'OpenShift 5.0 Regulation (EU 2022/2554)', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0 Regulation (EU 2024/1689)', expectTop1: 'regulation:eu/eu-ai-act' },
  { q: 'OpenShift 5.0 Regulation (EU 2024/2847)', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift 5.0 Directive (EU 2022/2555)', expectTop1: 'regulation:eu/nis2' },
  { q: 'RHACS Regulation (EU 2022/2554)', expectTop1: 'regulation:eu/dora' },
  { q: 'CIS Benchmark (v8)', expectZero: true },
  { q: 'CIS Benchmark (v8.1)', expectZero: true },
  { q: 'CIS Benchmark (8)', expectZero: true },
  { q: 'CIS-Benchmark 8', expectZero: true },
  { q: 'CIS-Benchmark v8.1', expectZero: true },
  { q: 'CIS Controls (v1.8)', expectZero: true },
  { q: 'CIS-Controls v1.8', expectZero: true },
  { q: 'NIAS (v2.0)', expectZero: true },
  { q: 'NIAS-v2.0', expectZero: true },
  { q: 'PCI DSS (v1)', expectZero: true },
  { q: 'PCI-DSS-v1', expectZero: true },
  { q: 'OpenShift 5.0 CIS OpenShift 8.1', expectZero: true },
  { q: 'OpenShift 5.0 CIS OpenShift 1.1', expectZero: true },
  { q: 'OCP 5.0 CIS OCP 8.1', expectZero: true },
  { q: 'OpenShift 5.0 Qatar National Information Assurance Standard v2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'RHACS Qatar National Information Assurance Standard v2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'CIS-Benchmark-8', expectZero: true },
  { q: 'PCI-DSS-1', expectZero: true },
  { q: 'PCI-DSS-2', expectZero: true },
  { q: 'PCI-DSS-3', expectZero: true },
  { q: 'CIS-Controls-7', expectZero: true },
  { q: 'CIS Controls 7', expectZero: true },
  { q: 'OpenShift 5.0 NIAS (v2.1)', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'NIAS-v2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'DISA STIG-V2R6', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'ISO 27001 (2022)', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001 (2013)', expectZero: true },
  { q: 'NIST SP 800-53 (Rev 5)', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST SP 800-53 (Rev 3)', expectZero: true },
  { q: 'NIST SP 800-53 (Rev 6)', expectZero: true },
  { q: 'NIST SP 800-53 (Rev 4) AC-2', expectZero: true },
  { q: 'Qatar National Information Assurance Standard v2.0', expectZero: true },
  { q: 'Qatar National Information Assurance Standard (v2.0)', expectZero: true },
  { q: 'DISA STIG OpenShift 2', expectZero: true },
  { q: 'DISA STIG OpenShift 3', expectZero: true },
  { q: 'DISA STIG OpenShift 140', expectZero: true },
  { q: 'STIG OCP 2', expectZero: true },
  { q: 'SOC (1)', expectZero: true },
  { q: 'SOC (3)', expectZero: true },
  { q: 'SOC (4)', expectZero: true },
  { q: 'OpenShift 5.0 SOC (3)', expectZero: true },
  { q: 'NIS (1)', expectZero: true },
  { q: 'NIS (3)', expectZero: true },
  { q: 'CIS Safeguard 1.1 OpenShift 5.0', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Safeguard 1.1 OpenShift', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Control 1.1 OpenShift 5.0', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Control 1.1 OpenShift', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS 1.1 OpenShift 5.0', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS 1.1 OpenShift', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'OpenShift 2-2-3-1', expectZero: true },
  { q: 'RHACS 2-2-3-1', expectZero: true },
  { q: 'OpenShift 1-1-1-1', expectZero: true },
  { q: 'Quay 2-2-3-1', expectZero: true },
  { q: 'Keycloak 1-1-1-1', expectZero: true },
  { q: 'OpenShift NIS2 Directive (EU) 2022/2555', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift 5.0 NIS2 Directive (EU) 2022/2555', expectTop1: 'regulation:eu/nis2' },
  { q: 'RHACS 5.0 NIS2 Directive (EU) 2022/2555', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift NIS2 (EU) 2022/2555', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift NIS (2)', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift 5.0 NIS (2)', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift SOC (2)', expectTop1: 'term:soc-2-and-iso-27001' },
  { q: 'OpenShift 5.0 SOC (2)', expectTop1: 'term:soc-2-and-iso-27001' },
  { q: 'OpenShift FIPS', expectInTop3: 'feature:ocp/fips-mode', forbidTop5: ['term:ml-dsa', 'term:ml-kem', 'resource:conforma-rhads-docs'] },
  { q: 'How does OpenShift do FIPS?', expectInTop3: 'feature:ocp/fips-mode', forbidTop5: ['term:ml-dsa', 'term:ml-kem', 'resource:conforma-rhads-docs'] },
  { q: 'OpenShift 5.0 FIPS', expectInTop3: 'feature:ocp/fips-mode', forbidTop5: ['term:ml-dsa', 'term:ml-kem', 'resource:conforma-rhads-docs'] },
  { q: 'RHACS FIPS', forbidTop5: ['term:ml-dsa', 'term:ml-kem', 'resource:conforma-rhads-docs'] },
  { q: 'OpenShift 164.999(a)(1)', expectZero: true },
  { q: 'ACM 164.999(a)(1)', expectZero: true },
  { q: 'RHACS 164.999(a)(1)', expectZero: true },
  { q: 'OpenShift 123_rule', expectZero: true },
  { q: 'OpenShift 27001:2013', expectZero: true },
  { q: 'OpenShift 2022/9999', expectZero: true },
  { q: 'RHACS 99.99 DORA', expectZero: true },
  { q: 'RHACS 99.99 PCI DSS', expectZero: true },
  { q: 'Quay 99.99 CIS', expectZero: true },
  { q: 'ACM 99.99 NIS2', expectZero: true },
  { q: 'Keycloak 99.99 ISO 27001', expectZero: true },
  { q: 'Compliance Operator 99.99 CIS', expectZero: true },
  { q: 'OpenShift AI 99.99 EU AI Act', expectZero: true },
  { q: 'PCI DSS RHACS 1.2', expectZero: true },
  { q: 'CIS Controls RHACS 1.1', expectZero: true },
  { q: 'ISO 27001 RHACS 5.1', expectZero: true },
  { q: 'PCI DSS 1.2 RHACS', expectTop1: 'control:pci-dss-4:1.2' },
  { q: 'RHACS PCI DSS 1.2', expectTop1: 'control:pci-dss-4:1.2' },
  { q: 'PCI DSS 1.2 OpenShift', expectTop1: 'control:pci-dss-4:1.2' },
  { q: 'OpenShift 4.22 RHACS PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift RHACS 5.0 PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift RHACS 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'RHACS 5.0 OpenShift DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0 RHACS DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift Service Mesh 3.5 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift Lightspeed 2.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift Container Platform 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift Container Platform 4.22 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Trusted Artifact Signer 1.5 CRA', expectTop1: 'regulation:eu/cra' },
  { q: 'Advanced Cluster Management 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Advanced Cluster Security 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Trusted Profile Analyzer 3.2 CRA', expectTop1: 'regulation:eu/cra' },
  { q: 'External Secrets Operator 1.0 PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift Virtualization DORA', expectInTop3: 'product:openshift-virtualization' },
  { q: 'OpenShift Virtualization 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift Virtualization 4.22 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'CNV 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'RHDA 3.2 CRA', expectTop1: 'regulation:eu/cra' },
  { q: 'Red Hat Dependency Analytics 3.2 CRA', expectTop1: 'regulation:eu/cra' },
  { q: 'Hardened Images 2026 CRA', expectTop1: 'regulation:eu/cra' },
  { q: 'Compliance Operator 1.10 CIS', expectTop1: 'framework:cis-ocp' },
  { q: 'Security Profiles Operator 0.10 CIS', expectTop1: 'framework:cis-ocp' },
  { q: 'SPO 0.10 CIS', expectTop1: 'framework:cis-ocp' },
  { q: 'cert-manager 1.20 PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 99', expectZero: true },
  { q: 'OpenShift 99.99', expectZero: true },
  { q: 'RHACS 99.99', expectZero: true },
  { q: 'Compliance Operator 99.99', expectZero: true },
  { q: 'Quay 99.99', expectZero: true },
  { q: 'OpenShift 99 RBAC', expectZero: true },
  { q: 'OpenShift 164.999', expectZero: true },
  { q: 'RHACS 164.999', expectZero: true },
  { q: 'OpenShift v5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'ocp v4.22', expectTop1: 'release:ocp:4.22' },
  { q: 'RHACS v5.0', expectTop1: 'release:rhacs:5.0' },
  { q: 'RHACS v4.11', expectTop1: 'release:rhacs:4.11' },
  { q: 'Advanced Cluster Management v5.0', expectInTop3: 'release:acm:5.0', order: ['release:acm:5.0', 'release:acm:2.17'] },
  { q: 'SecurityContextConstraints', expectInTop3: 'feature:ocp/scc-restricted' },
  { q: 'NIST AC-2 compliance', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'ISO 27001 A.8.1 compliance', expectTop1: 'control:iso-27001-2022:A.8.1' },
  { q: 'CIS Controls 1.1 compliance', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'DISA STIG CNTR-OS-000100 compliance', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000100' },
  { q: 'NERC CIP-007-6 compliance', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'PCI 6.3 compliance', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift-v5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OCP-v4.22', expectTop1: 'release:ocp:4.22' },
  { q: 'RHACS-v5.0', expectTop1: 'release:rhacs:5.0' },
  { q: 'RHACS-v4.11', expectTop1: 'release:rhacs:4.11' },
  { q: 'OpenShift (v5.0)', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift (v5.0) DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift (5.0) DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift (99.99)', expectZero: true },
  { q: 'OpenShift:99.99', expectZero: true },
  { q: 'OpenShift/99.99', expectZero: true },
  { q: 'RHACS (99.99)', expectZero: true },
  { q: 'PCI 6.3 audit', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'NIST AC-2 audit', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'CIS Controls 1.1 audit', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'ISO 27001 A.8.1 audit', expectTop1: 'control:iso-27001-2022:A.8.1' },
  { q: 'DISA STIG CNTR-OS-000100 audit', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000100' },
  { q: 'NERC CIP-007-6 audit', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'PCI reqs 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'CIS Controls safeguards 1.1', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'DISA STIG rules CNTR-OS-000100', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000100' },
  { q: 'ISO 27001 clauses A.8.1', expectTop1: 'control:iso-27001-2022:A.8.1' },
  { q: 'NIST sections AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift(99.99)', expectZero: true },
  { q: 'RHACS(99.99)', expectZero: true },
  { q: 'OpenShift(v5.0)', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift(v5.0) DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift(5.0) DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'RHACS(v5.0)', expectTop1: 'release:rhacs:5.0' },
  { q: 'OpenShift 99.99:', expectZero: true },
  { q: 'OpenShift 99.99: RBAC', expectZero: true },
  { q: 'OpenShift (99.99):', expectZero: true },
  { q: 'OpenShift 5.0: DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0: PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift (v5.0): DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'ISO 27001: OpenShift 5.0', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001:2022: OpenShift 5.0', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001: OpenShift', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001: RHACS', expectTop1: 'framework:iso-27001-2022' },
  { q: 'OpenShift v5', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift-v5', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift (v5)', expectTop1: 'release:ocp:5.0' },
  { q: 'RHACM v5', expectTop1: 'release:acm:5.0' },
  { q: 'OpenShift CIS Controls compliance', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OCP CIS Controls compliance', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift: 99.99', expectZero: true },
  { q: 'OpenShift / 99.99', expectZero: true },
  { q: 'RHACS: 99.99', expectZero: true },
  { q: 'OpenShift: v5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift / v5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift: 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift / 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'RHACS: 5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift: v5.0 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'reqs 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'sections 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'controls 3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'safeguards 10.6', expectInTop3: 'control:cis-controls-v8:10.6' },
  { q: 'rules 000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'safeguards 99.9', expectZero: true },
  { q: 'clauses 99.9', expectZero: true },
  { q: 'rules 999999', expectZero: true },
  { q: 'controls 99.9', expectZero: true },
  { q: 'PCI controls 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'NIST 800-53 controls AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'ISO 27001 controls A.8.13', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'DISA STIG controls CNTR-OS-000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'NERC CIP controls CIP-007-6', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'NIAS(v2.0)', expectZero: true },
  { q: 'PCI DSS(v1)', expectZero: true },
  { q: 'CIS Benchmark(v8)', expectZero: true },
  { q: 'CIS Controls(v1.8)', expectZero: true },
  { q: 'CIS Controls(7)', expectZero: true },
  { q: 'ISO 27001(2013)', expectZero: true },
  { q: 'ISO 27001(2022)', expectTop1: 'framework:iso-27001-2022' },
  { q: 'Kuadrant 99.99', expectZero: true },
  { q: 'Kuadrant(99.99)', expectZero: true },
  { q: 'Kuadrant v1.5', expectTop1: 'release:connectivity-link:1.5' },
  { q: 'Kuadrant(v1.5)', expectTop1: 'release:connectivity-link:1.5' },
  { q: 'Kuadrant 1.5 DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'Kuadrant PCI 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift 9.9:RBAC', expectZero: true },
  { q: 'OpenShift 9.9/RBAC', expectZero: true },
  { q: 'OpenShift 9.9:security', expectZero: true },
  { q: 'OpenShift (9.9):security', expectZero: true },
  { q: 'RHACS 9.9:RBAC', expectZero: true },
  { q: 'Kuadrant 9.9:security', expectZero: true },
  { q: 'OpenShift 5.0/9.9', expectZero: true },
  { q: 'OpenShift 9.9/5.0', expectZero: true },
  { q: 'OpenShift 5.0:DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0/DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 5.0:PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 5.0/PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'Kuadrant 1.5:DORA', expectTop1: 'regulation:eu/dora' },
  { q: 'ISO 27001:2022:OpenShift', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001:OpenShift', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001:RHACS', expectTop1: 'framework:iso-27001-2022' },
  { q: 'NIAS:v2.0', expectZero: true },
  { q: 'NIAS/v2.0', expectZero: true },
  { q: 'PCI DSS:v1', expectZero: true },
  { q: 'PCI DSS/v1', expectZero: true },
  { q: 'CIS Benchmark:v8', expectZero: true },
  { q: 'CIS Controls:v1.8', expectZero: true },
  { q: 'CIS Controls:7', expectZero: true },
  { q: 'SOC:1', expectZero: true },
  { q: 'SOC/3', expectZero: true },
  { q: 'PCI DSS:4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS/4.0.1', expectTop1: 'framework:pci-dss-4' },
  { q: 'CIS OpenShift:1.8', expectTop1: 'framework:cis-ocp' },
  { q: 'CIS Benchmark:1.8', expectTop1: 'framework:cis-ocp' },
  { q: 'NCSC CAF:4.0', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'OpenShift 5.0:9.9', expectZero: true },
  { q: 'OpenShift 9.9:5.0', expectZero: true },
  { q: 'OpenShift 5.0:99', expectZero: true },
  { q: 'OpenShift 99/5.0', expectZero: true },
  { q: 'OpenShift 5:9', expectZero: true },
  { q: 'OpenShift 5/9', expectZero: true },
  { q: 'OpenShift:5.0:9.9', expectZero: true },
  { q: 'OpenShift (5.0:9.9)', expectZero: true },
  { q: 'RHACS 5.0:9.9', expectZero: true },
  { q: 'Kuadrant 1.5:9.9', expectZero: true },
  { q: 'OpenShift 5.0 9.9', expectZero: true },
  { q: 'OpenShift 5.0 (9.9)', expectZero: true },
  { q: 'RHACS 5.0 9.9', expectZero: true },
  { q: 'Kuadrant 1.5 (9.9)', expectZero: true },
  { q: 'OpenShift 5.0 NIS:2', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift 5.0 NIS/2', expectTop1: 'regulation:eu/nis2' },
  { q: 'OpenShift 5.0 SOC:2', expectTop1: 'term:soc-2-and-iso-27001' },
  { q: 'OpenShift 5.0 SOC/2', expectTop1: 'term:soc-2-and-iso-27001' },
  { q: 'OpenShift 5.0 ISO 27001/2022', expectTop1: 'framework:iso-27001-2022' },
  { q: 'OpenShift 5.0 NIST 800-53:Rev 5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 NIST 800-53/Rev 5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0 NIST 800-53:r5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift 5.0:CIS Controls 2.1', expectTop1: 'control:cis-controls-v8:2.1' },
  { q: 'OpenShift 5.0/CIS Controls 2.1', expectTop1: 'control:cis-controls-v8:2.1' },
  { q: 'OpenShift:CIS Controls 2.1', expectTop1: 'control:cis-controls-v8:2.1' },
  { q: 'GDPR Art.32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR Art32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR Article32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'DORA Art.19', expectTop1: 'regulation:eu/dora' },
  { q: 'CRA Art.2', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift 5.0 GDPR Art.32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'Essential Cybersecurity Controls OpenShift 5.0', expectTop1: 'regulation:sa/nca-ecc' },
  { q: 'Saudi NCA Essential Cybersecurity Controls OpenShift 5.0', expectTop1: 'regulation:sa/nca-ecc' },
  { q: 'Essential Cybersecurity Controls RHACS 5.0', expectTop1: 'regulation:sa/nca-ecc' },
  { q: 'CIS Critical Security Controls OpenShift 5.0', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS Critical Security Controls RHACS 5.0', expectTop1: 'framework:cis-controls-v8' },
  { q: 'GDPR (Art.32)', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR (Article 32)', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR:Art.32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR/Art.32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'OpenShift 5.0 GDPR (Art.32)', expectTop1: 'regulation:eu/gdpr' },
  { q: 'DORA (Art.19)', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA:Art.19', expectTop1: 'regulation:eu/dora' },
  { q: 'CRA (Art.2)', expectTop1: 'regulation:eu/cra' },
  { q: 'NIST 800-53 (Rev5) AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53:Rev5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53 (Revision 5) AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift 5.0 NIST 800-53 (Rev5) AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'SP800-53:AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST800-53:AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift 5.0 NIST 800-53 (Rev5)', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift (5.0):9.9', expectZero: true },
  { q: 'OpenShift (5.0)/9.9', expectZero: true },
  { q: 'OpenShift (5.0)-9.9', expectZero: true },
  { q: 'RHACS (5.0):9.9', expectZero: true },
  { q: 'Kuadrant (1.5):9.9', expectZero: true },
  { q: 'OpenShift 5.0 5.0 9.9', expectZero: true },
  { q: 'OpenShift 5.0 4.20 9.9', expectZero: true },
  { q: 'OpenShift 5.0, 9.9', expectZero: true },
  { q: 'OpenShift 5.0; 9.9', expectZero: true },
  { q: 'OpenShift 5.0,9.9', expectZero: true },
  { q: 'OpenShift 5.0:1.0', expectZero: true },
  { q: 'PCI requirements OpenShift 5.0', expectInTop3: 'framework:pci-dss-4' },
  { q: 'NIST controls OpenShift 5.0', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'ISO controls OpenShift 5.0', expectTop1: 'framework:iso-27001-2022' },
  { q: 'DORA requirements OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'GDPR requirements OpenShift 5.0', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR rules OpenShift 5.0', expectTop1: 'regulation:eu/gdpr' },
  { q: 'NIS2 requirements OpenShift 5.0', expectTop1: 'regulation:eu/nis2' },
  { q: 'HIPAA safeguards OpenShift 5.0', expectTop1: 'regulation:us/hipaa' },
  { q: 'PCI requirements RHACS 5.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI requirements OpenShift 9.9', expectZero: true },
  { q: 'cert-manager 0.0', expectZero: true },
  { q: 'cert-manager 00.00', expectZero: true },
  { q: 'Compliance Operator 0.0', expectZero: true },
  { q: 'OADP 0.0', expectZero: true },
  { q: 'Trustee 0.0', expectZero: true },
  { q: 'RHACS 05.0', expectZero: true },
  { q: 'RHACS 4.00', expectZero: true },
  { q: 'Kuadrant 01.05', expectZero: true },
  { q: 'OpenShift AI 03.06', expectZero: true },
  { q: 'OpenShift (5.0, 9.9)', expectZero: true },
  { q: 'OpenShift (5.0; 9.9)', expectZero: true },
  { q: 'OpenShift (5.0 9.9)', expectZero: true },
  { q: 'OpenShift (5.0 & 9.9)', expectZero: true },
  { q: 'OpenShift (5.0 and 9.9)', expectZero: true },
  { q: 'OpenShift [9.9]', expectZero: true },
  { q: 'OpenShift 5.0+9.9', expectZero: true },
  { q: 'OpenShift 5.0|9.9', expectZero: true },
  { q: 'OpenShift 5.0~9.9', expectZero: true },
  { q: 'OpenShift 5.0 and 9.9', expectZero: true },
  { q: 'OpenShift 5.0(9.9)', expectZero: true },
  { q: 'OpenShift (5.0)(9.9)', expectZero: true },
  { q: 'RHACS (5.0, 9.9)', expectZero: true },
  { q: 'Kuadrant (1.5, 9.9)', expectZero: true },
  { q: 'OpenShift 5.0 5.0 5.0 5.0 5.0 5.0 9.9', expectZero: true },
  { q: 'OpenShift 5.0 4.20 4.21 4.22 5.0 5.0 9.9', expectZero: true },
  { q: 'SP800-53(AC-2)', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST800-53(AC-2)', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'SP800-53(Rev5) AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST800-53(Rev5) AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'DORA compliance requirements OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA requirements compliance OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'GDPR compliance rules OpenShift 5.0', expectTop1: 'regulation:eu/gdpr' },
  { q: 'NIS2 compliance requirements OpenShift 5.0', expectTop1: 'regulation:eu/nis2' },
  { q: 'CRA compliance controls OpenShift 5.0', expectTop1: 'regulation:eu/cra' },
  { q: 'HIPAA compliance rules OpenShift 5.0', expectTop1: 'regulation:us/hipaa' },
  { q: 'UAE IA compliance requirements OpenShift 5.0', expectTop1: 'regulation:ae/uae-ia' },
  { q: 'requirements DORA OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'NIST-800-53-Rev-3', expectZero: true },
  { q: 'NIST-800-53-Rev-6', expectZero: true },
  { q: 'NIST 800-53 Rev:3', expectZero: true },
  { q: 'NIST 800-53 Rev/3', expectZero: true },
  { q: 'NIST 800-53 Rev:6', expectZero: true },
  { q: 'NIST 800-53 Rev/6', expectZero: true },
  { q: 'NIST SP 800-53 Revision:6', expectZero: true },
  { q: 'NIST 800-53 Rev-5', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST 800-53 Rev-5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'SP800-53-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST800-53-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'SP800-53-Rev5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST800-53-Rev5 AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'GDPR Art-32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR Article-32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'DORA Art-19', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA requirements OpenShift 1', expectZero: true },
  { q: 'NIS2 requirements OpenShift 2', expectZero: true },
  { q: 'ISO 27001 controls OpenShift 1', expectZero: true },
  { q: 'requirements OpenShift 1', expectZero: true },
  { q: 'PCI requirements OpenShift 3.5', expectZero: true },
  { q: 'ISO 27001 controls OpenShift 5.1', expectZero: true },
  { q: 'OpenShift 5.0 vs 9.9', expectZero: true },
  { q: 'OpenShift 5.0 to 9.9', expectZero: true },
  { q: 'OpenShift 4.22 to 9.9', expectZero: true },
  { q: 'OpenShift 5.0 -> 9.9', expectZero: true },
  { q: 'OpenShift 5.0 – 9.9', expectZero: true },
  { q: 'OpenShift 5.0 — 9.9', expectZero: true },
  { q: 'OpenShift (5.0 vs 9.9)', expectZero: true },
  { q: 'OpenShift (5.0 to 9.9)', expectZero: true },
  { q: 'RHACS 4.11 to 9.9', expectZero: true },
  { q: 'OpenShift 9.9(a)', expectZero: true },
  { q: 'OpenShift 9.9(x)', expectZero: true },
  { q: 'OpenShift {9.9}', expectZero: true },
  { q: 'OpenShift = 9.9', expectZero: true },
  { q: 'OpenShift 9.9a', expectZero: true },
  { q: 'compliance CIS Controls OpenShift 5.0', expectTop1: 'framework:cis-controls-v8' },
  { q: 'controls CIS Controls OpenShift 5.0', expectTop1: 'framework:cis-controls-v8' },
  { q: 'requirements CIS Controls Red Hat OpenShift GitOps 1.23', expectTop1: 'framework:cis-controls-v8' },
  { q: 'DORA directive OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA framework OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA standard OpenShift 5.0', expectTop1: 'regulation:eu/dora' },
  { q: 'NIS2 framework OpenShift 5.0', expectTop1: 'regulation:eu/nis2' },
  { q: 'CRA standard OpenShift 5.0', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift 5.0-5.1', expectZero: true },
  { q: 'OpenShift 4.22-5.1', expectZero: true },
  { q: 'OpenShift 5.0-1', expectZero: true },
  { q: 'OpenShift 5.0-3.5', expectZero: true },
  { q: 'RHACS 4.11-5.0', expectTop1: 'product:rhacs' },
  { q: 'SP800-53-Rev5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-800-53-Rev5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53 Rev5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53 Rev.5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST 800-53 Revision5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift 5.0 → 9.9', expectZero: true },
  { q: 'OpenShift 5.0 => 9.9', expectZero: true },
  { q: 'OpenShift 5.0..9.9', expectZero: true },
  { q: 'OpenShift 5.0 → 5.1', expectZero: true },
  { q: 'OpenShift 5.0..5.1', expectZero: true },
  { q: 'OpenShift (9.9(a))', expectZero: true },
  { q: 'OpenShift [9.9(a)]', expectZero: true },
  { q: 'OpenShift {9.9(a)}', expectZero: true },
  { q: 'OpenShift (5.0 vs 9.9(a))', expectZero: true },
  { q: 'OpenShift 9.9ab', expectZero: true },
  { q: 'NIST-SP800-53-Rev5-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-53-AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-190', expectTop1: 'resource:nist-sp-800-190' },
  { q: 'Lightwell 2026 to 2027', expectZero: true },
  { q: 'Lightwell 2026 vs 2027', expectZero: true },
  { q: 'OpenShift 5.0 to 100', expectZero: true },
  { q: 'acm 5.0 to 100', expectZero: true },
  { q: 'OpenShift {v5.0}', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift v4.22→v5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'OpenShift v4.22-v5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'OpenShift v4.22..v5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'NERC CIP {CIP-002-5.1a}', expectTop1: 'control:nerc-cip:CIP-002-5.1a' },
  { q: 'NERC CIP {CIP-015-1}', expectTop1: 'control:nerc-cip:CIP-015-1' },
  { q: 'benchmark DISA STIG for Red Hat OpenShift RHACM 5.0', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'audit DISA STIG OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'standard DISA STIG OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'benchmark DISA STIG OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'audit CIS Benchmark OpenShift', expectTop1: 'framework:cis-ocp' },
  { q: 'requirements CIS Benchmark OpenShift', expectTop1: 'framework:cis-ocp' },
  { q: 'audit CIS OCP OpenShift', expectTop1: 'framework:cis-ocp' },
  { q: 'audit disa-stig-ocp ocp', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'benchmark disa-stig-ocp ocp', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'NIST-SP800-53-Rev5-AC-2 OpenShift', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-53-Rev5-AC-2 OpenShift 5.0', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-53-Rev5-AC-2 RHACS', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-53-AC-2 OpenShift', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'NIST-SP800-53-Rev5-AC-2 audit', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'ISO-27001-A.8.15 OpenShift', expectTop1: 'control:iso-27001-2022:A.8.15' },
  { q: 'ISO-27001-2022-A.8.15 OpenShift', expectTop1: 'control:iso-27001-2022:A.8.15' },
  { q: 'DISA-STIG-CNTR-OS-000150 RHACS', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000150' },
  { q: 'NERC-CIP-CIP-007-6 OpenShift', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'CIS OpenShift Benchmark 1.8 audit', expectTop1: 'control:cis-ocp:3.2.1', expectInTop3: 'framework:cis-ocp' },
  { q: 'CIS OpenShift 1.8 audit', expectInTop3: 'framework:cis-ocp' },
  { q: 'CIS OpenShift audit', expectInTop3: 'framework:cis-ocp' },
  { q: 'CIS OCP audit', expectInTop3: 'framework:cis-ocp' },
  { q: 'DISA STIG audit OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'DISA STIG OpenShift audit', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'DISA STIG standard OpenShift', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'DISA STIG OpenShift standard', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'DISA STIG OpenShift requirements', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'DISA STIG OpenShift benchmark', expectTop1: 'framework:disa-stig-ocp' },
  { q: 'PCI DSS audit', expectInTop3: 'framework:pci-dss-4' },
  { q: 'audit PCI DSS', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS requirements', expectTop1: 'framework:pci-dss-4' },
  { q: 'NIST SP 800-53 audit', expectInTop3: 'framework:nist-800-53-r5' },
  { q: 'ISO 27001 audit', expectInTop3: 'framework:iso-27001-2022' },
  { q: 'audit ISO 27001', expectTop1: 'framework:iso-27001-2022' },
  { q: 'NERC CIP audit', expectTop1: 'framework:nerc-cip' },
  { q: 'audit NERC CIP', expectTop1: 'framework:nerc-cip' },
  { q: 'CIS Controls audit', expectInTop3: 'framework:cis-controls-v8' },
  { q: 'DORA requirements', expectTop1: 'regulation:eu/dora' },
  { q: 'OpenShift 4-5', expectTop1: 'product:ocp' },
  { q: 'OCP 4-5.0', expectInTop3: 'product:ocp' },
  { q: 'RHACS 5-4.11', expectTop1: 'product:rhacs' },
  { q: 'Quay 5-3.16', expectTop1: 'product:quay' },
  { q: 'OpenShift 4-99', expectZero: true },
  { q: 'Lightwell 2026-2027', expectZero: true },
  { q: 'ISO-IEC-27001', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO-IEC-27001:2022', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO-IEC-27001-2022', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO-IEC-27001-A.8.15', expectTop1: 'control:iso-27001-2022:A.8.15' },
  { q: 'ISO-IEC-27001-2022-A.8.15', expectTop1: 'control:iso-27001-2022:A.8.15' },
  { q: 'GDPR-Article-32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR-Art.32', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR-Article-32 OpenShift', expectTop1: 'regulation:eu/gdpr' },
  { q: 'DORA-Article-19', expectTop1: 'regulation:eu/dora' },
  { q: 'CRA-Article-2', expectTop1: 'regulation:eu/cra' },
  { q: 'GDPR {Article 32}', expectTop1: 'regulation:eu/gdpr' },
  { q: 'GDPR {Art.32}', expectTop1: 'regulation:eu/gdpr' },
  { q: 'NIST 800-53 {Rev5}', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST 800-53 {Rev5} AC-2', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'SP800-53{AC-2}', expectTop1: 'control:nist-800-53-r5:AC-2' },
  { q: 'OpenShift 2026-5.0', expectZero: true },
  { q: 'RHACS 2026-5.0', expectZero: true },
  { q: 'Quay 2026-5.0', expectZero: true },
  { q: 'Lightwell 2026-5.0', expectZero: true },
  { q: 'cert-manager 2026-1.5', expectZero: true },
  { q: 'RHACM 2026-4.20', expectZero: true },
  { q: 'PCI DSS [4.0]', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS {4.0}', expectTop1: 'framework:pci-dss-4' },
  { q: 'CIS OpenShift [1.8]', expectTop1: 'framework:cis-ocp' },
  { q: 'CIS OpenShift {1.8}', expectTop1: 'framework:cis-ocp' },
  { q: 'CAF [4.0]', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'CAF {4.0}', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'NIST 800-53 {Rev5} OpenShift', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST 800-53 [Rev5] OpenShift', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'ISO 27001 [2022] OpenShift', expectTop1: 'framework:iso-27001-2022' },
  { q: 'ISO 27001 {2022} OpenShift', expectTop1: 'framework:iso-27001-2022' },
  { q: 'PCI DSS {4.0} OpenShift 5.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'SOC [1]', expectZero: true },
  { q: 'SOC {3}', expectZero: true },
  { q: 'CIS Controls [7]', expectZero: true },
  { q: 'CIS Controls {7}', expectZero: true },
  { q: 'OpenShift 140-5.0', expectZero: true },
  { q: 'OpenShift 203-5.0', expectZero: true },
  { q: 'OpenShift 512-5.0', expectZero: true },
  { q: 'OpenShift 1024-5.0', expectZero: true },
  { q: 'OpenShift 422-5.0', expectZero: true },
  { q: 'OpenShift-5.0.1', expectZero: true },
  { q: 'OpenShift-9.9.9', expectZero: true },
  { q: 'OpenShift-4.20.99', expectZero: true },
  { q: 'Keycloak-26.6.1', expectZero: true },
  { q: 'compliance-operator-9.9.9', expectZero: true },
  { q: 'OCP-v5.0.1', expectZero: true },
  { q: 'RHACS-v5.0.1', expectZero: true },
  { q: 'RHACM-v9.9.9', expectZero: true },
  { q: 'Quay-v5.0.1', expectZero: true },
  { q: 'OpenShift-v5.0.1', expectZero: true },
  { q: 'upgrade OpenShift to 5.1', expectZero: true },
  { q: 'migrate OpenShift to 5.1', expectZero: true },
  { q: 'upgrade OpenShift to 6.0', expectZero: true },
  { q: 'upgrade RHACS to 5.1', expectZero: true },
  { q: 'upgrade OpenShift AI to 4.0', expectZero: true },
  { q: 'OpenShift vs 6.0', expectZero: true },
  { q: 'OpenShift and 3.11', expectZero: true },
  { q: 'OpenShift or 6.0', expectZero: true },
  { q: 'upgrade OpenShift AI to 3.6', expectTop1: 'release:openshift-ai:3.6' },
  { q: '5.1 OpenShift', expectZero: true },
  { q: '6.0 OpenShift', expectZero: true },
  { q: '9.9 OpenShift', expectZero: true },
  { q: '6.0 RHACS', expectZero: true },
  { q: '140-5.0 OpenShift', expectZero: true },
  { q: '5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: '4.20 OpenShift', expectTop1: 'release:ocp:4.20' },
  { q: '5.0 RHACS', expectTop1: 'release:rhacs:5.0' },
  { q: 'upgrade OpenShift from 4.20 to 5.1', expectZero: true },
  { q: 'migrate OpenShift from 4.20 to 5.1', expectZero: true },
  { q: 'upgrade RHACS from 4.11 to 5.1', expectZero: true },
  { q: 'upgrade OpenShift AI from 3.5 to 4.0', expectZero: true },
  { q: 'upgrade Keycloak from 26.6 to 27.0', expectZero: true },
  { q: 'OpenShift from 4.20 to 5.1', expectZero: true },
  { q: 'upgrade OpenShift from 4.20 to 5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'upgrade OpenShift AI from 3.5 to 3.6', expectTop1: 'release:openshift-ai:3.6' },
  { q: 'whats new in 5.1 OpenShift', expectZero: true },
  { q: 'what is new in 5.1 OpenShift', expectZero: true },
  { q: 'upgrade to 5.1 OpenShift', expectZero: true },
  { q: 'migrate to 5.1 OpenShift', expectZero: true },
  { q: 'whats new in 6.0 OpenShift', expectZero: true },
  { q: 'upgrade to 6.0 OpenShift', expectZero: true },
  { q: 'whats new in 5.1 RHACS', expectZero: true },
  { q: 'whats new in 4.0 OpenShift AI', expectZero: true },
  { q: 'upgrade OpenShift to 6', expectZero: true },
  { q: 'migrate OpenShift to 6', expectZero: true },
  { q: 'upgrade RHACS to 6', expectZero: true },
  { q: 'upgrade Quay to 6', expectZero: true },
  { q: 'upgrade ACM to 6', expectZero: true },
  { q: 'PCI Req.6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI Req-6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI Req:6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI Req/6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI Req(6.3)', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'CIS Safeguard-1.1', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Safeguard:1.1', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Safeguard(1.1)', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Control-1.1', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'ISO Clause-A.8.13', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'Clause-A.8.13', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'STIG Rule-CNTR-OS-000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'STIG Rule-000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'Rule-000510', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: 'Req-3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'Control-3.5', expectTop1: 'control:pci-dss-4:3.5' },
  { q: 'Safeguard-10.6', expectInTop3: 'control:cis-controls-v8:10.6' },
  { q: '"OpenShift"', expectTop1: 'product:ocp' },
  { q: "'OpenShift'", expectTop1: 'product:ocp' },
  { q: '(OpenShift)', expectTop1: 'product:ocp' },
  { q: '"OCP"', expectTop1: 'product:ocp' },
  { q: '(OCP)', expectTop1: 'product:ocp' },
  { q: '[OCP]', expectTop1: 'product:ocp' },
  { q: '{OCP}', expectTop1: 'product:ocp' },
  { q: '"CNTR-OS"', expectTop1: 'framework:disa-stig-ocp' },
  { q: '(CNTR-OS)', expectTop1: 'framework:disa-stig-ocp' },
  { q: '"BES"', expectTop1: 'framework:nerc-cip' },
  { q: '(BES)', expectTop1: 'framework:nerc-cip' },
  { q: 'OpenShift upgrade to 5.1', expectZero: true },
  { q: 'OpenShift version 5.1', expectZero: true },
  { q: 'OpenShift release 5.1', expectZero: true },
  { q: 'version 5.1 OpenShift', expectZero: true },
  { q: 'OpenShift upgrade to 6', expectZero: true },
  { q: 'OpenShift upgrade from 4.20 to 5.1', expectZero: true },
  { q: 'OpenShift release 6.0', expectZero: true },
  { q: 'OpenShift v 5.1', expectZero: true },
  { q: 'RHACS upgrade to 5.1', expectZero: true },
  { q: 'RHACS upgrade to 6', expectZero: true },
  { q: 'RHACS version 5.1', expectZero: true },
  { q: 'ACM upgrade to 5.1', expectZero: true },
  { q: 'Quay upgrade from 3.16 to 5.1', expectZero: true },
  { q: 'OpenShift upgrade from 4.20 to 5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'RHACM upgrade to 5.0', expectTop1: 'release:acm:5.0' },
  { q: 'RHACM upgrade to 2.17', expectTop1: 'release:acm:2.17' },
  { q: 'whats new in 6 OpenShift', expectZero: true },
  { q: 'upgrade to 6 OpenShift', expectZero: true },
  { q: 'upgrade from 4.20 to 6 OpenShift', expectZero: true },
  { q: 'upgrade to 6 RHACS', expectZero: true },
  { q: 'upgrade to 6 ACM', expectZero: true },
  { q: 'migrate to 6 Quay', expectZero: true },
  { q: '6 OpenShift', expectZero: true },
  { q: 'upgrade from 5.1 to 5.0 OpenShift', expectZero: true },
  { q: 'upgrade from 3.11 to 5.0 OpenShift', expectZero: true },
  { q: '"OpenShift" 5.1', expectZero: true },
  { q: '(OpenShift) 5.1', expectZero: true },
  { q: '"RHACS" 5.1', expectZero: true },
  { q: '(ACM) 6.0', expectZero: true },
  { q: '[Quay] 5.1', expectZero: true },
  { q: 'PCI (Req-6.3)', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI "Req.6.3"', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI-Req.6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'PCI-Req-6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: '(Req-6.3)', expectInTop3: 'control:pci-dss-4:6.3' },
  { q: '"Req.6.3"', expectInTop3: 'control:pci-dss-4:6.3' },
  { q: 'CIS Controls (Safeguard-1.1)', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Controls-Safeguard.1.1', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'ISO 27001 (Clause-A.8.13)', expectTop1: 'control:iso-27001-2022:A.8.13' },
  { q: 'STIG (Rule-CNTR-OS-000510)', expectTop1: 'control:disa-stig-ocp:CNTR-OS-000510' },
  { q: '"CIS Controls" OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: '(CIS Controls) OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift (CIS Controls)', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift 4.20 to 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.20 -> 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.21 to 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.21 -> 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift upgrade 5.1', expectZero: true },
  { q: 'OpenShift upgrade 6', expectZero: true },
  { q: 'OpenShift upgrade 4.20 to 5.1', expectZero: true },
  { q: 'OpenShift upgrade 5.1 to 5.0', expectZero: true },
  { q: 'OpenShift migrate 4.20 to 5.1', expectZero: true },
  { q: 'OpenShift update 4.20 to 5.1', expectZero: true },
  { q: 'OpenShift upgrade 4.20 to 5.0', expectInTop3: 'release:ocp:5.0' },
  { q: 'OpenShift update 4.20 to 5.0', expectInTop3: 'release:ocp:5.0' },
  { q: '4.20 -> 5.1 OpenShift', expectZero: true },
  { q: '5.1 -> 4.20 OpenShift', expectZero: true },
  { q: '4.20 => 5.1 OpenShift', expectZero: true },
  { q: '4.20 → 5.1 OpenShift', expectZero: true },
  { q: '5.1 -> 5.0 OpenShift', expectZero: true },
  { q: '5.1 to 4.20 OpenShift', expectZero: true },
  { q: '5.1 → 5.0 OpenShift', expectZero: true },
  { q: '4.20 -> 5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: '4.20 → 5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: '4.20 to 5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift "5.1"', expectZero: true },
  { q: "OpenShift '5.1'", expectZero: true },
  { q: 'acm "5.1"', expectZero: true },
  { q: 'OpenShift version (5.1)', expectZero: true },
  { q: 'OpenShift release [5.1]', expectZero: true },
  { q: 'OpenShift upgrade to (5.1)', expectZero: true },
  { q: 'acm version (5.1)', expectZero: true },
  { q: 'acm release [5.1]', expectZero: true },
  { q: 'acm upgrade to (5.1)', expectZero: true },
  { q: 'OpenShift v. 5.1', expectZero: true },
  { q: 'acm v. 5.1', expectZero: true },
  { q: 'OpenShift_5.1', expectZero: true },
  { q: 'OpenShift v 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'rhacm v 5.0', expectTop1: 'release:acm:5.0' },
  { q: 'acm version 2.17', expectTop1: 'release:acm:2.17' },
  { q: 'rhacm version 2.17', expectTop1: 'release:acm:2.17' },
  { q: 'OpenShift {4.20, 5.0}', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift [4.20-5.0]', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.20 – 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.20 — 5.0', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift 4.20..5.0', expectTop1: 'release:ocp:5.0' },
  { q: '"NIST-SP800-53" AC-1', expectTop1: 'control:nist-800-53-r5:AC-1' },
  { q: 'PCI DSS "4.0"', expectTop1: 'framework:pci-dss-4' },
  { q: 'SOC "3"', expectZero: true },
  { q: '\u201cOpenShift\u201d 5.1', expectZero: true },
  { q: '\u2018OpenShift\u2019 5.1', expectZero: true },
  { q: 'OpenShift \u201c5.1\u201d', expectZero: true },
  { q: '\u201cCIS Controls\u201d OpenShift', expectTop1: 'framework:cis-controls-v8' },
  { q: 'PCI \u201cReq.6.3\u201d', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'RBAC', segment: 'fsi', expectTop1: 'feature:ocp/rbac-access-control' },
  { q: 'RBAC', segment: 'healthcare', expectTop1: 'feature:ocp/rbac-access-control' },
  { q: 'RBAC', segment: 'public-sector', expectTop1: 'feature:ocp/rbac-access-control' },
  { q: 'RBAC', segment: 'telco', expectTop1: 'feature:ocp/rbac-access-control' },
  { q: 'RBAC', segment: 'energy-and-utilities', expectTop1: 'feature:ocp/rbac-access-control' },
  { q: 'audit logs', segment: 'fsi', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'audit logs', segment: 'healthcare', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'audit logs', segment: 'public-sector', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'audit logs', segment: 'telco', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'audit logs', segment: 'energy-and-utilities', expectTop1: 'feature:ocp/api-audit-logs' },
  { q: 'DORA Art-11', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article 11', expectTop1: 'regulation:eu/dora' },
  { q: 'NIS2 Art:21', expectTop1: 'regulation:eu/nis2' },
  { q: 'NIS2 Art-21', expectTop1: 'regulation:eu/nis2' },
  { q: 'NIS2 Art 21', expectTop1: 'regulation:eu/nis2' },
  { q: 'HIPAA 164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA 164.312(a)(2)(iv)', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA §164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA 164.308', expectTop1: 'regulation:us/hipaa' },
  { q: 'EU AI Act Art 50', expectTop1: 'regulation:eu/eu-ai-act' },
  { q: 'DORA Art 999', expectZero: true },
  { q: 'HIPAA 164.999', expectZero: true },
  { q: 'GDPR Art 99', expectTop1: 'regulation:eu/gdpr' },
  { q: '2 OpenShift projects', expectNonEmpty: true },
  { q: '2 OpenShift operators', expectNonEmpty: true },
  { q: '2 OpenShift services', expectNonEmpty: true },
  { q: '2 OpenShift routes', expectNonEmpty: true },
  { q: '2 OpenShift deployments', expectNonEmpty: true },
  { q: '2 OpenShift secrets', expectNonEmpty: true },
  { q: '2 OpenShift certificates', expectNonEmpty: true },
  { q: '2 OpenShift registries', expectNonEmpty: true },
  { q: '2 OpenShift gateways', expectNonEmpty: true },
  { q: 'OpenShift 5.0-rc1', expectZero: true },
  { q: 'OpenShift 5.0-beta', expectZero: true },
  { q: 'OpenShift 5.0-alpha', expectZero: true },
  { q: 'OpenShift AI 3.6-rc1', expectZero: true },
  { q: 'HIPAA Security Rule 164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule 164.308', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule §164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule 164.312(a)(2)(iv)', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Section 164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Safeguard 164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'HIPAA Security Rule (45 CFR Part 164, Subpart C) 164.312', expectTop1: 'regulation:us/hipaa' },
  { q: 'DORA Article (11)', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article "11"', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article \u201c11\u201d', expectTop1: 'regulation:eu/dora' },
  { q: 'NIS2 Article (21)', expectTop1: 'regulation:eu/nis2' },
  { q: 'GDPR Article (32)', expectTop1: 'regulation:eu/gdpr' },
  { q: 'EU AI Act Article (50)', expectTop1: 'regulation:eu/eu-ai-act' },
  { q: 'CRA Article (14)', expectTop1: 'regulation:eu/cra' },
  { q: 'NIST SP 800-53 Rev (6)', expectZero: true },
  { q: 'NIST SP 800-53 Rev "6"', expectZero: true },
  { q: 'NIST SP 800-53 Rev \u201c6\u201d', expectZero: true },
  { q: 'NIST SP 800-53 Rev [6]', expectZero: true },
  { q: 'NIST SP 800-53 Revision (6)', expectZero: true },
  { q: 'NIST SP 800-53 Rev (3)', expectZero: true },
  { q: 'NIST SP 800-53 Rev "3"', expectZero: true },
  { q: 'NIST SP 800-53 Rev (5) requirements', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'NIST SP 800-53 Rev "5" requirements', expectTop1: 'framework:nist-800-53-r5' },
  { q: 'OpenShift upgrade 6 security', expectZero: true },
  { q: 'OpenShift upgrade to 6 security', expectZero: true },
  { q: 'OpenShift upgrade 6 RBAC', expectZero: true },
  { q: 'OpenShift migrate to 6 guide', expectZero: true },
  { q: 'OpenShift update to 6 checklist', expectZero: true },
  { q: 'RHACS upgrade 6 security', expectZero: true },
  { q: 'RHACS upgrade to 6 guide', expectZero: true },
  { q: 'OpenShift (v 5.0)', expectTop1: 'release:ocp:5.0' },
  { q: 'OpenShift (v. 5.0)', expectTop1: 'release:ocp:5.0' },
  { q: 'acm (version 2.17)', expectTop1: 'release:acm:2.17' },
  { q: 'OpenShift (v 5.1)', expectZero: true },
  { q: 'OpenShift (v. 5.1)', expectZero: true },
  { q: 'OpenShift [v 5.1]', expectZero: true },
  { q: 'OpenShift "v 5.1"', expectZero: true },
  { q: 'OpenShift (version 5.1)', expectZero: true },
  { q: 'OpenShift (release 5.1)', expectZero: true },
  { q: 'OpenShift [version 5.1]', expectZero: true },
  { q: 'OpenShift "version 5.1"', expectZero: true },
  { q: 'OpenShift upgrade to (version 5.1)', expectZero: true },
  { q: 'OpenShift: (5.1)', expectZero: true },
  { q: '(5.1) OpenShift', expectZero: true },
  { q: '"5.1" OpenShift', expectZero: true },
  { q: '\u201c5.1\u201d OpenShift', expectZero: true },
  { q: '[5.1] OpenShift', expectZero: true },
  { q: '(version 5.1) OpenShift', expectZero: true },
  { q: '(v 5.1) OpenShift', expectZero: true },
  { q: '4.20 -> (5.1) OpenShift', expectZero: true },
  { q: '(4.20) -> (5.1) OpenShift', expectZero: true },
  { q: '4.20 - 5.1 OpenShift', expectZero: true },
  { q: '5.0 - 5.1 acm', expectZero: true },
  { q: '5.0 - 6 rhacm', expectZero: true },
  { q: '4.20 - 5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: '4.20-5.0 OpenShift', expectTop1: 'release:ocp:5.0' },
  { q: 'PCI DSS v 4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS v. 4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS (v 4.0)', expectTop1: 'framework:pci-dss-4' },
  { q: 'CIS Controls v 8', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CIS Controls v 8.1', expectTop1: 'framework:cis-controls-v8' },
  { q: 'CAF v 4', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'NCSC CAF v 4.0', expectTop1: 'regulation:gb/ncsc-caf' },
  { q: 'NIA v 2.1', expectTop1: 'regulation:qa/nia-policy' },
  { q: 'upgrade OpenShift to 6 security', expectZero: true },
  { q: 'upgrade RHACS to 6 guide', expectZero: true },
  { q: 'upgrading OpenShift to 6 security', expectZero: true },
  { q: 'migrate OpenShift to 6 guide', expectZero: true },
  { q: 'update OpenShift to 6 notes', expectZero: true },
  { q: 'how do I upgrade OpenShift to 6 security', expectZero: true },
  { q: 'should we upgrade RHACS to 6 now', expectZero: true },
  { q: 'upgrade acm to 88 security', expectZero: true },
  { q: 'OpenShift CIS Controls v 8', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift 5.0 CIS Controls v 8', expectTop1: 'framework:cis-controls-v8' },
  { q: 'Compliance Operator CIS Controls v 8 compliance', expectTop1: 'framework:cis-controls-v8' },
  { q: 'OpenShift PCI DSS v 4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 5.0 PCI DSS v 4.0', expectTop1: 'framework:pci-dss-4' },
  { q: 'OpenShift 5.0 PCI DSS v 4.0 6.3', expectTop1: 'control:pci-dss-4:6.3' },
  { q: 'OpenShift 5.0 CIS Controls v 8 6.8', expectTop1: 'control:cis-controls-v8:6.8' },
  { q: 'OpenShift 5.0 PCI DSS v 4.0.1', expectTop1: 'framework:pci-dss-4' },
  { q: 'PCI DSS v 4.0.1', expectTop1: 'framework:pci-dss-4' },
  { q: 'DORA Article 11 requirements', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article 11 controls', expectTop1: 'regulation:eu/dora' },
  { q: 'CRA Article 2 requirements', expectTop1: 'regulation:eu/cra' },
  { q: 'CRA Article 2 rules', expectTop1: 'regulation:eu/cra' },
  { q: 'OpenShift 5.0 DORA Article 11 requirements', expectTop1: 'regulation:eu/dora' },
  { q: 'CIS Controls req:"1.1"', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Controls section:"1.1"', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'CIS Controls control:"1.1"', expectTop1: 'control:cis-controls-v8:1.1' },
  { q: 'OpenShift (v: 5.1)', expectZero: true },
  { q: 'OpenShift (v=5.1)', expectZero: true },
  { q: 'OpenShift version=(5.1)', expectZero: true },
  { q: 'OpenShift version = (5.1)', expectZero: true },
  { q: 'OpenShift, (5.1)', expectZero: true },
  { q: 'OpenShift; (5.1)', expectZero: true },
  { q: 'OpenShift v (5.1)', expectZero: true },
  { q: 'v (5.1) OpenShift', expectZero: true },
  { q: 'OpenShift v (5.0)', expectTop1: 'release:ocp:5.0' },
  { q: 'v: 5.1 OpenShift', expectZero: true },
  { q: 'v=5.1 OpenShift', expectZero: true },
  { q: '(v: 5.1) OpenShift', expectZero: true },
  { q: '(v=5.1) OpenShift', expectZero: true },
  { q: 'version=(5.1) OpenShift', expectZero: true },
  { q: '4.20a -> 5.0 OpenShift', expectZero: true },
  { q: '4.20-rc1 -> 5.0 OpenShift', expectZero: true },
  { q: '5.0-rc1 -> 5.0 OpenShift', expectZero: true },
  { q: '5.1 and 5.0 OpenShift', expectZero: true },
  { q: '6 and 5.0 OpenShift', expectZero: true },
  { q: '4.20 and 5.1 OpenShift', expectZero: true },
  { q: 'v4.20 and 5.0 OpenShift', expectInTop3: 'release:ocp:5.0' },
  { q: '4.20 and v5.0 OpenShift', expectInTop3: 'release:ocp:5.0' },
  { q: '4.20 vs v5.0 OpenShift', expectInTop3: 'release:ocp:5.0' },
  { q: 'NIST SP 800-53 Rev=6', expectZero: true },
  { q: 'NIST SP 800-53 Rev=(6)', expectZero: true },
  { q: 'NIST SP 800-53 Rev=3', expectZero: true },
  { q: 'DORA Article=11', expectTop1: 'regulation:eu/dora' },
  { q: 'DORA Article=(11)', expectTop1: 'regulation:eu/dora' },
];

// Verify per-Q&A labs are never flooded with unrelated track-level or multi-cap demo labs,
// and every track's regulations intersect that track's mapped hubs
for (const tr of catalog.tracks) {
  const tData = readJson(`tracks/${tr.id}.json`);
  const trackHubs = new Set();
  for (const q of tData.questions ?? []) {
    for (const cd of q.capability_details ?? []) {
      for (const h of cd.hubs ?? []) trackHubs.add(h.hub);
    }
    const allowedLabs = new Set();
    for (const c of q.capability_details ?? []) for (const k of c.labs ?? []) allowedLabs.add(k);
    for (const d of q.demos ?? []) if (d.lab && (d.capabilities?.length ?? 0) <= 1) allowedLabs.add(d.lab);
    const leaked = (q.labs ?? []).map((l) => l.key).filter((k) => !allowedLabs.has(k));
    check(
      'Pillar 7: Q&A Relevance',
      `q:${q.id}:no_unrelated_track_lab_flood`,
      leaked.length === 0,
      `Question "${q.id}" leaked unrelated track/multi-cap demo labs not tied to its capabilities: [${leaked.join(', ')}]`,
    );
  }
  const unmappedRegs = (tData.regulations ?? [])
    .filter((r) => !(r.hubs ?? []).some((h) => trackHubs.has(h)))
    .map((r) => r.id);
  check(
    'Pillar 7: Track Regulations',
    `track:${tr.id}:regulations_match_track_hubs`,
    unmappedRegs.length === 0,
    `Track "${tr.id}" attached regulations unrelated to its hubs: [${unmappedRegs.join(', ')}]`,
  );
}

// Verify Flashcards formatting & multi-layer hub add-on coverage
const compiledFlashcards = readJson('flashcards.json');
const searchDocsList = Object.entries(rawIdx.documentIds ?? {}).map(([k, id]) => ({ id, ...(rawIdx.storedFields?.[k] ?? {}) }));
const searchDocById = new Map(searchDocsList.map((d) => [d.id, d]));
for (const card of compiledFlashcards.cards ?? []) {
  if (card.id.startsWith('comp:fw:')) {
    check(
      'Pillar 7: Flashcards',
      `card:${card.id}:clean_version_prompt`,
      !/\(vr\d/i.test(card.prompt) && !/\([^)]*\([^)]*\)/.test(card.prompt),
      `Flashcard "${card.id}" has malformed version string in prompt: "${card.prompt}"`,
    );
    const fwId = card.id.slice('comp:fw:'.length);
    const fwYaml = readYaml(`content/compliance/frameworks/${fwId}/_framework.yaml`);
    if (fwYaml?.scannable_note) {
      check(
        'Pillar 7: Flashcards',
        `card:${card.id}:surfaces_scannable_note`,
        card.talk_track.includes(fwYaml.scannable_note) && !card.answer.includes(fwYaml.scannable_note),
        `Flashcard "${card.id}" must include framework scannable_note once (in prominent talk_track callout) without duplicating it verbatim in answer`,
      );
      const fwCtrlJson = readJson(`controls/${fwId}.json`);
      const fwCat = (catalog.frameworks ?? []).find((f) => f.id === fwId);
      const fwSearch = searchDocById.get(`framework:${fwId}`);
      check(
        'Pillar 7: Compliance Surface Parity',
        `framework:${fwId}:scannable_note_propagated`,
        fwCtrlJson?.scannable_note === fwYaml.scannable_note &&
          fwCat?.scannable_note === fwYaml.scannable_note &&
          Boolean(fwSearch?.text?.includes(fwYaml.scannable_note)) &&
          (fwSearch?.text?.length ?? 999) <= 420,
        `Framework "${fwId}" scannable_note missing from controls/${fwId}.json, catalog.json, or truncated beyond 420-char search snippet (${fwSearch?.text?.length} chars)`,
      );
    }
    for (const prof of fwYaml?.scannable_by ?? []) {
      check(
        'Pillar 7: Flashcards',
        `card:${card.id}:talk_track_includes_profile:${prof}`,
        card.talk_track.includes(prof),
        `Flashcard "${card.id}" talk_track silently truncated scannable_by profile "${prof}"`,
      );
    }
  }
  if (card.id.startsWith('scen:')) {
    const capId = card.id.slice('scen:'.length);
    const capFile = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === capId);
    if (capFile) {
      const capYaml = readYaml(path.relative(ROOT, capFile));
      const featMats = (capYaml?.features ?? []).map((fid) => {
        const [pid, fslug] = fid.split('/');
        return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
      });
      const nonGaOnly = featMats.length > 0 && featMats.every((m) => m !== 'ga');
      if (nonGaOnly) {
        check(
          'Pillar 7: Flashcards',
          `card:${card.id}:surfaces_non_ga_maturity`,
          /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test(card.answer ?? ''),
          `Non-GA-only scenario flashcard "${card.id}" omits Technology Preview / Developer Preview / Verify before quoting tag in answer`,
        );
      }
    }
  }
  if (card.id.startsWith('q:')) {
    const qId = card.id.slice('q:'.length);
    const [trId, qSlug] = qId.split('/');
    const qYaml = readYaml(`content/use-cases/${trId}/questions/${qSlug}.yaml`);
    const featMats = (qYaml?.capabilities ?? []).flatMap((cid) => {
      const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === cid);
      const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
      return (cy?.features ?? []).map((fid) => {
        const [pid, fslug] = fid.split('/');
        return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
      });
    });
    if (featMats.length > 0 && featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Flashcards',
        `card:${card.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test(card.answer ?? ''),
        `Q&A flashcard "${card.id}" backed by non-GA feature(s) omits Technology Preview / Developer Preview / Verify before quoting tag in answer`,
      );
    }
  }
}

// Verify every Q&A that points readers to "check the linked ... feature card" actually has >=1 linked feature with a populated support field,
// and ZERO track objections, standalone flashcards, today.json items, topic Q&As, search snippets, feature summaries, hub coverage_notes, or track stories carry dead relative "below"/"above" pointers
const DEAD_BELOW_POINTER_RE = /\b(?:check|see)\s+(?:the\s+)?linked\s+[a-z0-9 -]*feature\s+(?:cards?|maturity(?:\s+and\s+verified\s+scope)?)\s+below\b|\bin the linked feature card\b|\band linked feature cards\b/i;
const DEAD_STANDALONE_SPATIAL_RE = /\b(?:check|see|confirm|verify)\b[^.()]{0,90}\b(?:below|above)\b/i;
for (const tr of catalog.tracks ?? []) {
  const trData = readJson(`tracks/${tr.id}.json`);
  for (const q of trData.questions ?? []) {
    if (/check the linked [a-z0-9 -]*feature cards?/i.test(q.answer ?? '')) {
      const hasSupportCard = (q.features ?? []).some((f) => typeof f.support === 'string' && f.support.trim().length > 0);
      check(
        'Pillar 7: Pointer Integrity',
        `qa:${q.id}:linked_feature_card_has_support`,
        hasSupportCard,
        `Q&A "${q.id}" tells readers to check the linked feature card below, but none of its linked features carry a populated support field`,
      );
    }
  }
  if (trData.story) {
    const storyText = `${trData.story.today ?? ''} ${trData.story.if_nothing_changes ?? ''} ${trData.story.after ?? ''}`;
    check(
      'Pillar 7: Pointer Integrity',
      `track:${tr.id}:story:no_dead_below_pointer`,
      !DEAD_STANDALONE_SPATIAL_RE.test(storyText),
      `Track "${tr.id}" story contains a dead relative "below"/"above" pointer (Prep Sheets and collapsed Track Overview render no feature cards underneath)`,
    );
  }
  for (let i = 0; i < (trData.objections ?? []).length; i++) {
    const reply = trData.objections[i]?.reply ?? '';
    check(
      'Pillar 7: Pointer Integrity',
      `track:${tr.id}:objection:${i}:no_dead_below_pointer`,
      !DEAD_BELOW_POINTER_RE.test(reply) && !DEAD_STANDALONE_SPATIAL_RE.test(reply),
      `Track "${tr.id}" objection[${i}] contains a dead relative "below"/"above" or "linked feature cards" pointer`,
    );
  }
}
for (const card of compiledFlashcards.cards ?? []) {
  check(
    'Pillar 7: Pointer Integrity',
    `card:${card.id}:no_dead_below_pointer`,
    !DEAD_BELOW_POINTER_RE.test(`${card.answer ?? ''} ${card.talk_track ?? ''}`) &&
      !DEAD_STANDALONE_SPATIAL_RE.test(`${card.answer ?? ''} ${card.talk_track ?? ''}`),
    `Standalone flashcard "${card.id}" contains a dead relative "below"/"above" or "linked feature cards" pointer`,
  );
}
const compiledToday = readJson('today.json');
for (const item of compiledToday.one_thing_a_day ?? []) {
  check(
    'Pillar 7: Pointer Integrity',
    `today:one_thing:${item.id}:no_dead_below_pointer`,
    !DEAD_STANDALONE_SPATIAL_RE.test(item.summary ?? ''),
    `Today page one_thing_a_day item "${item.id}" contains a dead relative "below"/"above" pointer`,
  );
}
for (const tf of fs.readdirSync(path.join(DATA_DIR, 'topics')).filter((f) => f.endsWith('.json'))) {
  const tDoc = readJson(`topics/${tf}`);
  for (const q of tDoc.questions ?? []) {
    check(
      'Pillar 7: Pointer Integrity',
      `topic:${tDoc.id}:qa:${q.id}:no_dead_below_pointer`,
      !DEAD_STANDALONE_SPATIAL_RE.test(q.answer ?? ''),
      `Topic "${tDoc.id}" Q&A "${q.id}" contains a dead relative "below"/"above" pointer`,
    );
  }
  for (const c of tDoc.capabilities ?? []) {
    const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === c.id);
    const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
    const featMats = (cy?.features ?? []).map((fid) => {
      const [pid, fslug] = fid.split('/');
      return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
    });
    if (featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Maturity Projection',
        `topic:${tDoc.id}:cap:${c.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test(c.concept ?? ''),
        `Topic "${tDoc.id}" capability "${c.id}" backed by non-GA feature(s) omits non-GA maturity notice`,
      );
    }
  }
  for (const tn of tDoc.news ?? []) {
    const nFile = walkYamlFiles(path.join(CONTENT_DIR, 'pulse', 'news')).find((f) => path.basename(f, '.yaml') === tn.id);
    const ny = nFile ? readYaml(path.relative(ROOT, nFile)) : null;
    const capIds = new Set([
      ...(ny?.answer_with?.capabilities ?? []),
      ...(ny?.answer_with?.questions ?? []).flatMap((qid) => {
        const [trId, qSlug] = qid.split('/');
        return readYaml(`content/use-cases/${trId}/questions/${qSlug}.yaml`)?.capabilities ?? [];
      }),
    ]);
    const featMats = [...capIds].flatMap((cid) => {
      const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === cid);
      const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
      return (cy?.features ?? []).map((fid) => {
        const [pid, fslug] = fid.split('/');
        return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
      });
    });
    if (featMats.some((m) => m !== 'ga')) {
      const hasGa = featMats.some((m) => m === 'ga');
      check(
        'Pillar 7: Maturity Projection',
        `topic:${tDoc.id}:news:${tn.id}:surfaces_non_ga_maturity`,
        Array.isArray(tn.non_ga_maturities) && tn.non_ga_maturities.length > 0,
        `Topic "${tDoc.id}" news item "${tn.id}" backed by non-GA feature(s) omits non_ga_maturities`,
      );
      check(
        'Pillar 7: Maturity Projection',
        `topic:${tDoc.id}:news:${tn.id}:non_ga_notes_qualified`,
        Array.isArray(tn.non_ga_notes) &&
          tn.non_ga_notes.length === (tn.non_ga_maturities?.length ?? 0) &&
          tn.non_ga_notes.every(
            (note) => note.mixed === hasGa && Array.isArray(note.features) && note.features.length > 0,
          ),
        `Topic "${tDoc.id}" news item "${tn.id}" must emit qualified non_ga_notes with accurate mixed=${hasGa} and feature names`,
      );
    }
  }
}

// Verify qualified non_ga_notes on today.json products and products/*.json (included_operators & companion_products)
const portfolioHasGa = new Map();
for (const pdir of fs.readdirSync(path.join(CONTENT_DIR, 'portfolio'))) {
  const fdir = path.join(CONTENT_DIR, 'portfolio', pdir, 'features');
  if (!fs.existsSync(fdir)) continue;
  const hasGa = walkYamlFiles(fdir).some((f) => (readYaml(path.relative(ROOT, f))?.maturity ?? 'ga') === 'ga');
  portfolioHasGa.set(pdir, hasGa);
}
const todayDoc = readJson('today.json');
for (const item of [...(todayDoc.items ?? []), ...(todayDoc.archived_items ?? [])]) {
  for (const p of item.products ?? []) {
    if ((p.non_ga_maturities ?? []).length > 0) {
      const expectedMixed = Boolean(portfolioHasGa.get(p.id));
      check(
        'Pillar 7: Maturity Projection',
        `today:${item.id}:product:${p.id}:non_ga_notes_qualified`,
        Array.isArray(p.non_ga_notes) &&
          p.non_ga_notes.length === p.non_ga_maturities.length &&
          p.non_ga_notes.every(
            (note) =>
              note.mixed === expectedMixed && Array.isArray(note.features) && note.features.length > 0,
          ),
        `today.json news "${item.id}" product "${p.id}" must emit qualified non_ga_notes with mixed=${expectedMixed} (matching owning product GA status) and feature names`,
      );
    }
  }
}
for (const pf of fs.readdirSync(path.join(DATA_DIR, 'products')).filter((f) => f.endsWith('.json'))) {
  const pDoc = readJson(`products/${pf}`);
  for (const op of pDoc.included_operators ?? []) {
    if ((op.non_ga_maturities ?? []).length > 0) {
      check(
        'Pillar 7: Maturity Projection',
        `product:${pDoc.id}:included_op:${op.id}:non_ga_notes_qualified`,
        Array.isArray(op.non_ga_notes) &&
          op.non_ga_notes.length === op.non_ga_maturities.length &&
          op.non_ga_notes.every(
            (note) => typeof note.mixed === 'boolean' && Array.isArray(note.features) && note.features.length > 0,
          ),
        `products/${pf} included_operator "${op.id}" must emit qualified non_ga_notes with mixed flag and feature names`,
      );
    }
  }
  for (const pq of pDoc.questions ?? []) {
    for (const pFeat of pq.product_features ?? []) {
      const featProd = pFeat.id.split('/')[0];
      if (featProd !== pDoc.id) {
        check(
          'Pillar 7: Product Attribution',
          `product:${pDoc.id}:q:${pq.id}:feat:${pFeat.id}:attributes_included_operator`,
          pFeat.product === featProd && typeof pFeat.product_name === 'string' && pFeat.product_name.length > 0,
          `products/${pf} question "${pq.id}" rolls up feature "${pFeat.id}" without preserving owning operator product/product_name`,
        );
      }
    }
    const compTiers = (pq.companion_products ?? []).map((cp) => {
      if (cp.tier === 'core-platform') return 0;
      if (cp.tier === 'included-operator') return 1;
      if (cp.tier === 'add-on-product') return 2;
      return 3;
    });
    const tiersSorted = compTiers.every((t, i) => i === 0 || t >= compTiers[i - 1]);
    check(
      'Pillar 7: Product Attribution',
      `product:${pDoc.id}:q:${pq.id}:companions_tier_sorted`,
      tiersSorted,
      `products/${pf} question "${pq.id}" companion_products must be sorted by tier (core-platform / included-operator before add-on-product)`,
    );
    for (const cp of pq.companion_products ?? []) {
      if ((cp.non_ga_maturities ?? []).length > 0) {
        const expectedMixed = Boolean(portfolioHasGa.get(cp.id));
        check(
          'Pillar 7: Maturity Projection',
          `product:${pDoc.id}:q:${pq.id}:companion:${cp.id}:non_ga_notes_qualified`,
          Array.isArray(cp.non_ga_notes) &&
            cp.non_ga_notes.length === cp.non_ga_maturities.length &&
            cp.non_ga_notes.every(
              (note) =>
                note.mixed === expectedMixed && Array.isArray(note.features) && note.features.length > 0,
            ),
          `products/${pf} question "${pq.id}" companion "${cp.id}" must emit qualified non_ga_notes with mixed=${expectedMixed} (matching owning product GA status) and feature names`,
        );
      }
    }
  }
}
// Static UI guard: no aggregate TSX page may map raw non_ga_maturities directly into bare <MaturityLabel>
const uiSourceFiles = [];
(function walkTsx(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkTsx(full);
    else if (ent.name.endsWith('.tsx')) uiSourceFiles.push(full);
  }
})(path.join(ROOT, 'site', 'src'));
for (const uFile of uiSourceFiles) {
  const rel = path.relative(ROOT, uFile);
  const src = fs.readFileSync(uFile, 'utf8');
  check(
    'Pillar 7: Maturity Projection',
    `ui:${rel}:no_unqualified_aggregate_maturity_pill`,
    !/\.non_ga_maturities\b/.test(src),
    `${rel} renders raw non_ga_maturities directly; use AggregateMaturityLabels with non_ga_notes so mixed GA/non-GA scopes show "Includes ..." and feature names`,
  );
}
const newsAccordionSrc = fs.readFileSync(
  path.join(ROOT, 'site', 'src', 'components', 'NewsAccordionList.tsx'),
  'utf8',
);
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:NewsAccordionList:filters_demos_products_questions_by_stack',
  /computeExcludedProductSet/.test(newsAccordionSrc) &&
    /isDemoAllowedForStack/.test(newsAccordionSrc) &&
    /visibleFirstDemo/.test(newsAccordionSrc) &&
    /visibleProducts/.test(newsAccordionSrc) &&
    /visibleQuickQuestions/.test(newsAccordionSrc) &&
    /visibleTracks/.test(newsAccordionSrc),
  'site/src/components/NewsAccordionList.tsx must filter demos, products, tracks, and quick_questions against the active Customer Stack',
);
const compliancePagesSrc = fs.readFileSync(
  path.join(ROOT, 'site', 'src', 'pages', 'CompliancePages.tsx'),
  'utf8',
);
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:ControlDetailPage:filters_questions_by_stack',
  /visibleControlQuestions/.test(compliancePagesSrc) && /computeExcludedProductSet/.test(compliancePagesSrc),
  'site/src/pages/CompliancePages.tsx ControlDetailPage must filter linked customer questions by active Customer Stack',
);
const entityPagesSrc = fs.readFileSync(
  path.join(ROOT, 'site', 'src', 'pages', 'EntityDetailPages.tsx'),
  'utf8',
);
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:EntityDetailPages:filters_cap_questions_and_resources_by_stack',
  /visibleCapQuestions/.test(entityPagesSrc) && /isResourceAllowedForStack/.test(entityPagesSrc),
  'site/src/pages/EntityDetailPages.tsx must filter CapabilityDetailPage questions and ResourcesPage items by active Customer Stack',
);
const allNewsSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'AllNewsPage.tsx'), 'utf8');
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:AllNewsPage:filters_product_dropdown_by_stack',
  /computeExcludedProductSet/.test(allNewsSrc) && /effectiveProductFilter/.test(allNewsSrc),
  'site/src/pages/AllNewsPage.tsx must filter its Products involved dropdown and active selection by Customer Stack',
);
const labDetailSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'LabDetailPage.tsx'), 'utf8');
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:LabDetailPage:filters_labs_and_pagination_by_stack',
  /computeExcludedProductSet/.test(labDetailSrc) &&
    (labDetailSrc.match(/isLabAllowedForStack/g) ?? []).length >= 3 &&
    /labProducts/.test(labDetailSrc) &&
    /hiddenByStackCount/.test(labDetailSrc),
  'site/src/pages/LabDetailPage.tsx must filter LabsIndexPage and LabDetailPage prev/next pagination by active Customer Stack using capability-derived labProducts',
);
const demoViewerSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'components', 'DemoViewer.tsx'), 'utf8');
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:DemoViewer:filters_related_lab_by_stack',
  /computeExcludedProductSet/.test(demoViewerSrc) &&
    /isLabAllowedForStack/.test(demoViewerSrc) &&
    /showRelatedLab/.test(demoViewerSrc),
  'site/src/components/DemoViewer.tsx must gate demo.lab_info against the active Customer Stack via isLabAllowedForStack',
);
const productBreakdownSrc = fs.readFileSync(
  path.join(ROOT, 'site', 'src', 'components', 'ProductBreakdown.tsx'),
  'utf8',
);
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:ProductBreakdown:partial_stack_has_show_all_action',
  (productBreakdownSrc.match(/setStackAll\(\)/g) ?? []).length >= 2,
  'site/src/components/ProductBreakdown.tsx must render the Show all products reset action in both all-excluded and partial-stack warnings',
);
const searchPageSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'SearchPage.tsx'), 'utf8');
check(
  'Pillar 7: Search Safety',
  'ui:SearchPage:blocks_or_fallback_on_strict_ids',
  /allowOrFallback/.test(searchPageSrc) &&
    /hasStructuredIdToken/.test(searchPageSrc) &&
    /hasComplianceNumericQuery/.test(searchPageSrc) &&
    /CVE-\\d\{4\}-\\d\{4,\}/.test(searchPageSrc) &&
    /cveExactRe/.test(searchPageSrc) &&
    /controlExactRe/.test(searchPageSrc) &&
    /\/\\d\/\.test\(term\)/.test(searchPageSrc) &&
    /orFallbackQuery/.test(searchPageSrc) &&
    /unfilteredCount === 0/.test(searchPageSrc),
  'SearchPage.tsx must block OR fallback & fuzzy/prefix matching and apply exact ID post-filtering on explicit CVE/structured/compliance-numeric IDs, strip numeric noise from OR fallback, and check unfilteredCount before showing untracked CVE empty state',
);
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:SearchPage:filters_results_by_stack',
  /computeExcludedProductSet/.test(searchPageSrc) &&
    /h\.type === 'capability' \|\| h\.type === 'question'/.test(searchPageSrc) &&
    /isDemoAllowedForStack/.test(searchPageSrc) &&
    /isLabAllowedForStack/.test(searchPageSrc) &&
    /isResourceAllowedForStack/.test(searchPageSrc) &&
    /hiddenInSelectedTypesCount/.test(searchPageSrc) &&
    /setStackAll\(\)/.test(searchPageSrc),
  'site/src/pages/SearchPage.tsx must filter search results (including excluded-product-only questions) by active Customer Stack exclusions, scope Showing X of Y counts to active content types, and expose a Show all products reset action',
);
const portfolioPageSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'PortfolioPage.tsx'), 'utf8');
check(
  'Pillar 7: Customer Stack Filtering',
  'ui:PortfolioPage:filters_products_by_stack',
  /computeExcludedProductSet/.test(portfolioPageSrc) &&
    /stackAllowedProducts/.test(portfolioPageSrc) &&
    /hiddenByStackCount/.test(portfolioPageSrc) &&
    /setStackAll\(\)/.test(portfolioPageSrc),
  'site/src/pages/PortfolioPage.tsx must filter products and tier counts by active Customer Stack exclusions and expose a Show all products reset action',
);
const viteConfigSrc = fs.readFileSync(path.join(ROOT, 'site', 'vite.config.ts'), 'utf8');
check(
  'Pillar 7: Build Hygiene',
  'build:vite_pwa_no_duplicate_data_includeAssets',
  !/includeAssets:\s*\[\s*['"]data\/\*\*\/\*['"]\s*\]/.test(viteConfigSrc),
  'site/vite.config.ts must not set includeAssets: ["data/**/*"] alongside workbox.globPatterns matching json/xml (causes duplicate sw.js precache entries)',
);
const trackPageSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'TrackPage.tsx'), 'utf8');
check(
  'Pillar 7: Deep-Link Safety',
  'ui:TrackPage:surfaces_deep_linked_excluded_question',
  /deepLinkedExcludedQuestion/.test(trackPageSrc) &&
    !/\{strings\.trackTabs\.qa\} \(\{matchingStackQuestions\.length\}\)/.test(trackPageSrc) &&
    !/showingPrefix\} \{matchingStackQuestions\.length\}/.test(trackPageSrc),
  'TrackPage.tsx must surface deep-linked ?q=<slug> questions and align both Q&A tab and Customer Stack filter counts with displayedStackQuestions.length',
);
const prepSheetSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'PrepSheetPage.tsx'), 'utf8');
check(
  'Pillar 7: UI Hygiene',
  'ui:PrepSheetPage:deduplicates_executive_outcomes',
  /sharedExecOutcomes/.test(prepSheetSrc) && /isCapabilityAllowedForStack/.test(prepSheetSrc),
  'PrepSheetPage.tsx must deduplicate shared executive/manager outcomes once per track and filter out excluded add-on-only capabilities under Customer Stack filters',
);
const prepBuilderSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'pages', 'PrepBuilderPage.tsx'), 'utf8');
check(
  'Pillar 7: UI Hygiene',
  'ui:PrepBuilderPage:filters_excluded_capabilities',
  /isCapabilityAllowedForStack/.test(prepBuilderSrc),
  'PrepBuilderPage.tsx must filter out excluded add-on-only capabilities from Executive Outcomes and 4-Layer Solution Breakdown',
);
check(
  'Pillar 7: UI Hygiene',
  'ui:TrackPage:filters_excluded_capabilities',
  /isCapabilityAllowedForStack/.test(trackPageSrc) &&
    !/const primaryCap = q\.capability_details\[0\];/.test(trackPageSrc),
  'TrackPage.tsx must filter out excluded add-on-only capabilities from primaryCap, 4-Layer Solution Breakdown, and executive outcomes',
);
const resolutionSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'lib', 'resolution.ts'), 'utf8');
check(
  'Pillar 7: UI Hygiene',
  'ui:resolution:deduplicates_audience_blocks',
  /sharedOutcomesBlock/.test(resolutionSrc) && /sharedDefaultBlock/.test(resolutionSrc),
  'resolution.ts resolveAudienceBlocks must deduplicate shared executive outcomes and default q.answer blocks across multiple selected same-group audiences',
);
check(
  'Pillar 7: UI Hygiene',
  'ui:AllNewsPage:matches_topic_display_names',
  /topicMap\.get\(t\)/.test(allNewsSrc),
  'AllNewsPage.tsx keyword filter must match displayed topic names via topicMap.get(t), not raw hyphenated topic slugs alone',
);
const markdownTextSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'components', 'MarkdownText.tsx'), 'utf8');
check(
  'Pillar 7: UI Hygiene',
  'ui:MarkdownText:acronym_case_and_hyphen_boundary',
  /\^\[A-Z0-9-\]\{2,\}\$/.test(markdownTextSrc) &&
    /\[A-Za-z0-9\]-/.test(markdownTextSrc) &&
    /-\[A-Za-z0-9\]/.test(markdownTextSrc),
  'MarkdownText.tsx must treat ALL-CAPS acronyms as case-sensitive and avoid splitting hyphenated alphanumeric identifiers or compound words on either side',
);
for (const vFile of ['site/src/components/ProductBreakdown.tsx', 'site/src/components/FeaturesTable.tsx']) {
  const vSrc = fs.readFileSync(path.join(ROOT, vFile), 'utf8');
  check(
    'Pillar 7: UI Hygiene',
    `ui:${vFile}:uses_formatVersionLabel`,
    /formatVersionLabel\(f\.since\)/.test(vSrc) && !/sincePrefix\} \{f\.since\}/.test(vSrc),
    `${vFile} must format f.since via formatVersionLabel(f.since) for consistent "Since vX.Y" display`,
  );
}
for (const sd of searchDocsList) {
  if (sd.type === 'question' || sd.type === 'feature') {
    check(
      'Pillar 7: Pointer Integrity',
      `search:${sd.id}:no_dead_below_pointer`,
      !DEAD_STANDALONE_SPATIAL_RE.test(sd.text ?? ''),
      `Search index snippet "${sd.id}" contains a dead relative "below"/"above" pointer`,
    );
  }
  if (sd.type === 'news') {
    const nid = sd.id.slice('news:'.length);
    const nFile = walkYamlFiles(path.join(CONTENT_DIR, 'pulse', 'news')).find((f) => path.basename(f, '.yaml') === nid);
    const ny = nFile ? readYaml(path.relative(ROOT, nFile)) : null;
    const capIds = new Set([
      ...(ny?.answer_with?.capabilities ?? []),
      ...(ny?.answer_with?.questions ?? []).flatMap((qid) => {
        const [trId, qSlug] = qid.split('/');
        return readYaml(`content/use-cases/${trId}/questions/${qSlug}.yaml`)?.capabilities ?? [];
      }),
    ]);
    const featMats = [...capIds].flatMap((cid) => {
      const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === cid);
      const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
      return (cy?.features ?? []).map((fid) => {
        const [pid, fslug] = fid.split('/');
        return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
      });
    });
    if (featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Maturity Projection',
        `search:${sd.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test((sd.text ?? '').slice(0, 220)),
        `Search index snippet "${sd.id}" backed by non-GA feature(s) omits maturity prefix within 220-char snippet`,
      );
    }
  }
  if (sd.type === 'product' && sd.id.startsWith('product:')) {
    const pid = sd.id.slice('product:'.length);
    const featDir = path.join(CONTENT_DIR, 'portfolio', pid, 'features');
    const featMats = fs.existsSync(featDir)
      ? walkYamlFiles(featDir).map((f) => readYaml(path.relative(ROOT, f))?.maturity ?? 'ga')
      : [];
    if (featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Maturity Projection',
        `search:${sd.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test((sd.text ?? '').slice(0, 220)),
        `Search index snippet "${sd.id}" backed by non-GA feature(s) omits maturity prefix within 220-char snippet`,
      );
    }
  }
  if (sd.type === 'feature') {
    const fid = sd.id.slice('feature:'.length);
    const [pid, fslug] = fid.split('/');
    const fy = readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`);
    if (fy?.maturity && fy.maturity !== 'ga') {
      check(
        'Pillar 7: Maturity Projection',
        `search:${sd.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test((sd.text ?? '').slice(0, 220)),
        `Search index snippet "${sd.id}" (${fy.maturity}) omits non-GA maturity prefix within 220-char snippet`,
      );
    }
  }
  if (sd.type === 'capability') {
    const cid = sd.id.slice('capability:'.length);
    const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === cid);
    const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
    const featMats = (cy?.features ?? []).map((fid) => {
      const [pid, fslug] = fid.split('/');
      return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
    });
    if (featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Maturity Projection',
        `search:${sd.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test((sd.text ?? '').slice(0, 220)),
        `Search index snippet "${sd.id}" backed by non-GA feature(s) omits maturity prefix within 220-char snippet`,
      );
    }
  }
  if (sd.type === 'question') {
    const qid = sd.id.slice('question:'.length);
    const [trId, qSlug] = qid.split('/');
    const qy = readYaml(`content/use-cases/${trId}/questions/${qSlug}.yaml`);
    const featMats = (qy?.capabilities ?? []).flatMap((cid) => {
      const cf = walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')).find((f) => path.basename(f, '.yaml') === cid);
      const cy = cf ? readYaml(path.relative(ROOT, cf)) : null;
      return (cy?.features ?? []).map((fid) => {
        const [pid, fslug] = fid.split('/');
        return readYaml(`content/portfolio/${pid}/features/${fslug}.yaml`)?.maturity ?? 'ga';
      });
    });
    if (featMats.some((m) => m !== 'ga')) {
      check(
        'Pillar 7: Maturity Projection',
        `search:${sd.id}:surfaces_non_ga_maturity`,
        /\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/.test((sd.text ?? '').slice(0, 220)),
        `Search index snippet "${sd.id}" backed by non-GA feature(s) omits maturity prefix within 220-char snippet`,
      );
    }
  }
}
for (const cf of walkYamlFiles(path.join(CONTENT_DIR, 'capabilities'))) {
  const rel = path.relative(ROOT, cf);
  const cy = readYaml(rel);
  for (const h of cy?.hubs ?? []) {
    check(
      'Pillar 7: Pointer Integrity',
      `${rel}:hub:${h.hub}:no_dead_below_pointer`,
      !DEAD_STANDALONE_SPATIAL_RE.test(h.coverage_note ?? ''),
      `Capability "${rel}" hub "${h.hub}" coverage_note contains a dead "below" pointer (rendered beneath FeaturesTable)`,
    );
  }
}
for (const ff of walkYamlFiles(path.join(CONTENT_DIR, 'portfolio')).filter((f) => f.includes(`${path.sep}features${path.sep}`))) {
  const rel = path.relative(ROOT, ff);
  const fy = readYaml(rel);
  check(
    'Pillar 7: Pointer Integrity',
    `${rel}:summary:no_dead_below_pointer`,
    !DEAD_STANDALONE_SPATIAL_RE.test(fy?.summary ?? ''),
    `Feature "${rel}" summary contains a dead "below" pointer`,
  );
}
// Ban relative spatial pointers ("below"/"above", "in this track", "See linked portfolio feature cards") across ALL in-scope content YAML files
const CONTENT_SPATIAL_RE = /\b(?:(?:check|see|confirm|verify)\b[^.\n()]{0,90}\b(?:below|above)\b|milestones below|platform layer above|in this track|See linked portfolio feature cards)\b/i;
for (const cf of [
  ...walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'use-cases')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'portfolio')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library')),
]) {
  const rel = path.relative(ROOT, cf);
  const flat = fs.readFileSync(cf, 'utf8').replace(/\s+/g, ' ');
  check(
    'Pillar 7: Pointer Integrity',
    `${rel}:no_spatial_below_above_pointer`,
    !CONTENT_SPATIAL_RE.test(flat),
    `Content YAML "${rel}" contains a relative spatial/dangling pointer ("below"/"above"/"in this track"/"See linked portfolio feature cards") that breaks on standalone/collapsed views`,
  );
}
const aiHubCard = (compiledFlashcards.cards ?? []).find((c) => c.id === 'comp:hub:ai-governance');
check(
  'Pillar 7: Flashcards',
  'card:comp:hub:ai-governance:includes_addons',
  Boolean(aiHubCard && /OpenShift AI/i.test(aiHubCard.answer)),
  `Flashcard comp:hub:ai-governance dropped optional add-on products from multi-layer capabilities`,
);
// Verify NO comp:hub:* flashcard silently truncates flagship mapped products
const supplyHubCard = (compiledFlashcards.cards ?? []).find((c) => c.id === 'comp:hub:supply-chain-integrity');
check(
  'Pillar 7: Flashcards',
  'card:comp:hub:supply-chain-integrity:no_product_truncation',
  Boolean(supplyHubCard && /Trusted Artifact Signer/i.test(supplyHubCard.answer) && /Trusted Profile Analyzer/i.test(supplyHubCard.answer) && /Advanced Cluster Security/i.test(supplyHubCard.answer)),
  `Flashcard comp:hub:supply-chain-integrity silently truncated flagship mapped products`,
);
const secretsHubCard = (compiledFlashcards.cards ?? []).find((c) => c.id === 'comp:hub:secrets-and-cryptography');
check(
  'Pillar 7: Flashcards',
  'card:comp:hub:secrets-and-cryptography:no_product_truncation',
  Boolean(secretsHubCard && /Secrets Store CSI/i.test(secretsHubCard.answer) && /Zero Trust Workload Identity Manager/i.test(secretsHubCard.answer)),
  `Flashcard comp:hub:secrets-and-cryptography silently truncated included operators`,
);

// Verify executive capability outcomes stay plain-English (zero raw CRD/CLI/unexplained internal acronyms)
const RAW_EXEC_OUTCOME_JARGON = /\b(RuntimeClass|ValidatingAdmissionPolicy|oc-mirror|roxctl|ScanSettingBinding|MachineConfigPool|MachineConfig|MachineSet|EgressFirewall|EgressIPs?|ClusterCSIDriver|ClusterImagePolicy|ClusterLogForwarder|FlowCollector|TailoredProfile|CustomRule|ClusterExtension|PolicySets?|AuthorizationPolicy|ExternalSecret|ApplicationSets?|RoleBindings?|NetworkPolicies|APIServer|IngressController|KubeletConfig|ResourceQuotas?|LimitRanges?|UID 0|SCCs?|CRs?|ANP|UDN|CUDN|VPA)\b/;
for (const capFile of walkYamlFiles(path.join(CONTENT_DIR, 'capabilities'))) {
  const rel = path.relative(ROOT, capFile);
  const parsed = readYaml(rel);
  if (parsed?.delivery_mode && Array.isArray(parsed.features) && parsed.features.length > 0) {
    const tiers = new Set(parsed.features.map((fid) => prodTierById.get(String(fid).split('/')[0])).filter(Boolean));
    const hasPlatform = tiers.has('core-platform') || tiers.has('included-operator');
    const hasAddon = tiers.has('add-on-product');
    if (hasPlatform && hasAddon) {
      check(
        'Pillar 7: Capability Delivery Mode',
        `${rel}:mixed_features_require_hybrid`,
        parsed.delivery_mode === 'hybrid',
        `Capability mixes built-in/included and add-on features but has delivery_mode "${parsed.delivery_mode}" (expected "hybrid")`,
      );
    }
  }
  if (!parsed?.outcomes) continue;
  const outText = [parsed.outcomes.risk, parsed.outcomes.metric, parsed.outcomes.effort, parsed.outcomes.money]
    .filter(Boolean)
    .join(' ');
  const m = RAW_EXEC_OUTCOME_JARGON.exec(outText);
  check(
    'Pillar 7: Executive Outcomes Clarity',
    `${rel}:plain_english_outcomes`,
    !m,
    `Executive outcome field contains raw CRD/CLI/internal acronym "${m?.[0]}" — translate to plain English for CISO/salesperson framing`,
  );
}

// Verify zero internal repo cache jargon leaks into customer-facing content/ YAML prose
const INTERNAL_CACHE_LEAK = /\b(not cached locally|locally cached|cached\s+[A-Z0-9\s.-]+\s+PDFs?|docs-cache)\b/i;
for (const cf of walkYamlFiles(CONTENT_DIR)) {
  const rel = path.relative(ROOT, cf);
  const raw = fs.readFileSync(cf, 'utf8');
  const m = INTERNAL_CACHE_LEAK.exec(raw);
  check(
    'Pillar 7: Customer-Facing Hygiene',
    `${rel}:no_internal_cache_jargon`,
    !m,
    `Customer-facing YAML leaks internal repo cache wording "${m?.[0]}"`,
  );
}

// Verify Compliance Blueprints never misclassify built-in OpenShift / included operators as optional add-ons
for (const regFile of fs.readdirSync(path.join(DATA_DIR, 'regulations')).filter((f) => f.endsWith('.json'))) {
  const rDoc = readJson(`regulations/${regFile}`);
  for (const r of rDoc.regulations ?? []) {
    for (const hd of r.hub_details ?? []) {
      const bp = hd.compliance_blueprint;
      if (!bp) continue;
      const misclassifiedBuiltIn = (bp.addon_capabilities ?? [])
        .flatMap((c) => c.features ?? [])
        .filter((f) => f.product_tier === 'core-platform' || f.product_tier === 'included-operator');
      check(
        'Pillar 7: Blueprint Tier Integrity',
        `reg:${r.id}:hub:${hd.id}:no_builtin_in_addons`,
        misclassifiedBuiltIn.length === 0,
        `Hub "${hd.id}" on "${r.id}" misclassified built-in/included features under addon_capabilities (${misclassifiedBuiltIn.map((f) => f.id).join(', ')})`,
      );
    }
  }
}

for (const test of searchAssertions) {
  const { hits, hasExplicitControlIntent, hasProseHyphenOnly, qMatchNorm } = runSearchFull(test.q, test.segment ?? '');
  const ids = hits.slice(0, 5).map((h) => h.id);
  const qTag = test.segment ? `${test.q}[seg=${test.segment}]` : test.q;
  if (test.expectZero) {
    check('Pillar 7: Search', `query:${qTag}:zero`, hits.length === 0, `Expected 0 results for nonexistent ID "${qTag}", got [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.expectNonEmpty) {
    check('Pillar 7: Search', `query:${qTag}:non_empty`, hits.length > 0, `Expected >0 results for "${qTag}", got []`);
  }
  if (test.expectTop1) {
    check('Pillar 7: Search', `query:${qTag}:top1`, ids[0] === test.expectTop1, `Expected #1 ${test.expectTop1}, got [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.expectInTop3) {
    check('Pillar 7: Search', `query:${qTag}:top3`, ids.slice(0, 3).includes(test.expectInTop3), `Expected ${test.expectInTop3} in top 3, got [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.expectInTop5) {
    check('Pillar 7: Search', `query:${qTag}:top5`, ids.slice(0, 5).includes(test.expectInTop5), `Expected ${test.expectInTop5} in top 5, got [${ids.join(', ')}]`);
  }
  if (test.expectFeatureInTop3) {
    const featIds = hits.filter((h) => h.type === 'feature').slice(0, 3).map((h) => h.id);
    check('Pillar 7: Search', `query:${test.q}:feature_top3`, featIds.includes(test.expectFeatureInTop3), `Expected ${test.expectFeatureInTop3} in top 3 features, got [${featIds.join(', ')}]`);
  }
  if (test.forbidTop3) {
    const list = Array.isArray(test.forbidTop3) ? test.forbidTop3 : [test.forbidTop3];
    const bad = list.filter((f) => ids.slice(0, 3).includes(f));
    check('Pillar 7: Search', `query:${test.q}:forbid`, bad.length === 0, `Forbidden hit(s) [${bad.join(', ')}] appeared in top 3: [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.forbidTop5) {
    const bad = test.forbidTop5.filter((f) => ids.includes(f));
    check('Pillar 7: Search', `query:${test.q}:forbid_top5`, bad.length === 0, `Forbidden hit(s) [${bad.join(', ')}] appeared in top 5: [${ids.join(', ')}]`);
  }
  if (test.forbidBestControl) {
    const hasExactProd = hits
      .filter((h) => h.type === 'product')
      .some((p) => isExactProductMatch(p.id, String(p.title ?? ''), qMatchNorm, p.exact_aliases));
    const topCtrl = hits.find((h) => h.type === 'framework' || h.type === 'regulation' || h.type === 'control');
    const hasBestCtrl = Boolean(
      !hasExactProd &&
        !hasProseHyphenOnly &&
        topCtrl &&
        topCtrl.id === hits[0]?.id &&
        topCtrl.score >= 15 &&
        (topCtrl.type !== 'control' || hasExplicitControlIntent),
    );
    check(
      'Pillar 7: Search',
      `query:${test.q}:no_false_best_control`,
      !hasBestCtrl,
      `Prose query "${test.q}" falsely triggered Best control match banner (${topCtrl?.id})`,
    );
  }
  if (test.expectHigherThan) {
    const [a, b] = test.expectHigherThan;
    const allIds = hits.map((h) => h.id);
    const ia = allIds.indexOf(a);
    const ib = allIds.indexOf(b);
    check('Pillar 7: Search', `query:${test.q}:order`, ia !== -1 && (ib === -1 || ia < ib), `Expected ${a} (rank ${ia}) to rank above ${b} (rank ${ib})`);
  }
}

// ============================================================================
// Pillar 8: Single-Owner Truth (Anti-Duplication Across Durable Narrative Layers)
// Product version pins, GA/Tech Preview prose tags, and internal CR/bug-ID specs
// belong exclusively in content/portfolio/ (and dated release briefings: pulse/
// news + explicit intent: whats-new Q&As) and render live via ProductBreakdown
// and FeaturesTable. Never copy-paste them into durable narrative files.
// ============================================================================
const durableNarrativeFiles = [
  ...walkYamlFiles(path.join(CONTENT_DIR, 'capabilities')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'use-cases')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'gaps')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'compliance', 'hubs')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'compliance', 'regulations')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'compliance', 'frameworks')).filter(
    (f) => path.basename(f) === 'controls.yaml',
  ),
  path.join(CONTENT_DIR, 'proof', 'manual-rules.yaml'),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'glossary')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'topics')).filter(
    (f) => path.basename(f) !== 'openshift-5-security-upgrade.yaml',
  ),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'resources')).filter((f) => {
    const parsedRes = readYaml(path.relative(ROOT, f));
    return parsedRes?.url && !/\/\d+\.\d+(?:\/|$)/.test(String(parsedRes.url));
  }),
];

// Permanent guard: enterprise-wide frameworks span organizational/ISMS/CDE/Authorization-Boundary
// controls beyond OpenShift platform hubs, so every control must use relation: intersects.
const ENTERPRISE_INTERSECTS_FRAMEWORKS = ['cis-controls-v8', 'iso-27001-2022', 'nerc-cip', 'nist-800-53-r5', 'pci-dss-4'];
for (const efw of ENTERPRISE_INTERSECTS_FRAMEWORKS) {
  const ctrls = readYaml(`content/compliance/frameworks/${efw}/controls.yaml`) ?? [];
  for (const c of ctrls) {
    check(
      'Pillar 2: Compliance Honesty',
      `enterprise_framework:${efw}:${c.key}:relation_intersects`,
      c.relation === 'intersects',
      `Enterprise-wide framework "${efw}" control "${c.key}" uses relation "${c.relation}" instead of "intersects" (enterprise controls span outside OpenShift platform hubs)`,
    );
  }
}

// Permanent guard: TrackPage & PrepSheetPage stack filtering parity (gaps, resources, and non-duplicated defaultAnswer)
{
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:track_page_gaps_use_stack_active_questions',
    /for\s*\(\s*const\s+q\s+of\s+stackActiveTrackQuestions\s*\)\s*for\s*\(\s*const\s+g\s+of\s+q\.gaps\s*\)/.test(trackPageSrc),
    'TrackPage.tsx must aggregate Tab 0 gaps over stackActiveTrackQuestions (not unfiltered visibleQuestions)',
  );
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:track_and_prep_filter_resources_by_stack',
    trackPageSrc.includes('filters.stackMode === \'included-only\' || allAddonsExcluded') &&
      prepSheetSrc.includes('filters.stackMode === \'included-only\' || allAddonsExcluded') &&
      trackPageSrc.includes('isResourceAllowedForStack(') &&
      prepSheetSrc.includes('isResourceAllowedForStack('),
    'TrackPage.tsx and PrepSheetPage.tsx must filter track.resources using isResourceAllowedForStack(..., allAddonsExcluded-monotonic stackMode, filters.excludedProducts)',
  );
  const ctxSrc = fs.readFileSync(path.join(ROOT, 'site/src/lib/context.tsx'), 'utf8');
  check(
    'Pillar 7: UI Hygiene',
    'ui:context_resets_stale_region_on_segment_change',
    ctxSrc.includes("urlSegment !== null && urlSegment !== stored.segment ? '' : stored.region") &&
      ctxSrc.includes("hasSeg && nextSegment !== prev.segment"),
    'context.tsx must reset stale region when an incoming URL specifies a different segment without a region param',
  );
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:context_materializes_all_portfolio_addons_from_included_only',
    ctxSrc.includes('const allPortfolioProducts = portfolio?.products ?? [];'),
    'context.tsx toggleExcludedProduct must materialize all portfolio add-ons from portfolio.products when re-enabling an add-on from included-only mode',
  );
  const pulseSrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/PulseDetailPages.tsx'), 'utf8');
  const bpSrc = fs.readFileSync(path.join(ROOT, 'site/src/components/ComplianceBlueprint.tsx'), 'utf8');
  const ftSrc = fs.readFileSync(path.join(ROOT, 'site/src/components/FeaturesTable.tsx'), 'utf8');
  const entitySrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/EntityDetailPages.tsx'), 'utf8');
  const compSrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/CompliancePages.tsx'), 'utf8');
  const cveCardSrc = fs.readFileSync(path.join(ROOT, 'site/src/components/CveCard.tsx'), 'utf8');
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:all_stack_button_checks_stackMode',
    trackPageSrc.includes("filters.stackMode === 'all' &&") &&
      trackPageSrc.includes('filters.excludedProducts.length === 0') &&
      trackPageSrc.includes("filters.stackMode === 'included-only' && filters.excludedProducts.length === 0") &&
      prepBuilderSrc.includes("filters.stackMode === 'included-only' && filters.excludedProducts.length === 0") &&
      prepSheetSrc.includes("filters.stackMode === 'included-only' && filters.excludedProducts.length === 0") &&
      ctxSrc.includes("allAddons.every((p) => nextSet.has(p.id))"),
    'TrackPage, PrepBuilderPage, and PrepSheetPage must check global stackMode & excludedProducts.length === 0 for both All Red Hat stack and OpenShift + Included Operators only presets',
  );
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:news_blueprint_capability_respect_customer_stack',
    pulseSrc.includes('excludedProducts={excludedProducts}') &&
      pulseSrc.includes('visibleNewsQuestions') &&
      pulseSrc.includes('news.capability_products') &&
      pulseSrc.includes('visibleTopicQuestions') &&
      pulseSrc.includes('visibleTopicCapabilities') &&
      pulseSrc.includes('visibleTopicResources') &&
      pulseSrc.includes('isDemoAllowedForStack(') &&
      bpSrc.includes('computeExcludedProductSet(') &&
      ftSrc.includes('computeExcludedProductSet(') &&
      entitySrc.includes('computeExcludedProductSet(') &&
      entitySrc.includes('prodExcludedProducts') &&
      entitySrc.includes('isLabAllowedForStack(') &&
      entitySrc.includes('isDemoAllowedForStack(') &&
      entitySrc.includes('<FeaturesTable features={prod.features} excludedProducts={new Set()} />') &&
      cveCardSrc.includes('isDemoAllowedForStack('),
    'NewsPage, TopicPage, ComplianceBlueprint, FeaturesTable, CapabilityDetailPage, ProductDetailPage (companions/rolled-up ops + explicit own features), and CveCard must all respect Customer Stack filtering accurately',
  );
  check(
    'Pillar 7: UI Hygiene',
    'ui:track_page_no_duplicated_default_answer',
    trackPageSrc.includes('!audienceBlocks.some((blk) => Boolean(blk.defaultAnswer))'),
    'TrackPage.tsx must suppress duplicate q.answer rendering when audienceBlocks already renders blk.defaultAnswer',
  );
  check(
    'Pillar 7: Stack Filtering Parity',
    'ui:track_and_prep_builder_guard_platform_layer',
    trackPageSrc.includes('capHasActivePlatform(') && prepBuilderSrc.includes('capHasActivePlatform('),
    'TrackPage.tsx and PrepBuilderPage.tsx must guard solution_layers.platform via capHasActivePlatform() when core/included platform products are excluded',
  );
  check(
    'Pillar 7: UI Hygiene',
    'ui:product_page_syncs_release_version_param',
    entitySrc.includes("next.set('v', rel.version)") && !entitySrc.includes('if (versionParam) setSelectedVersion(versionParam)'),
    'EntityDetailPages.tsx must sync ?v= on release switcher clicks and reset selectedVersion when ?v= is cleared',
  );
  const ctrlPageSlice = compSrc.slice(compSrc.indexOf('function ControlDetailContent'));
  check(
    'Pillar 7: UI Hygiene',
    'ui:compliance_pages_no_dup_scannable_note_or_locked_filter_accordion',
    !compSrc.includes('expandedHubs.has(hubId) || q.length > 0') &&
      (ctrlPageSlice.match(/\{fw\.scannable_note\}/g) ?? []).length === 1,
    'CompliancePages.tsx must not lock filtered hub accordions open or duplicate fw.scannable_note on ControlDetailPage',
  );
  check(
    'Pillar 7: UI Hygiene',
    'ui:track_page_discovery_clears_local_qa_filters',
    /if\s*\(\s*tSlug\s*===\s*track\.id\s*&&\s*qSlug\s*\)\s*\{[\s\S]{0,120}setQaFilter\(''\)[\s\S]{0,80}setDifficultyFilter\(''\)/.test(trackPageSrc),
    'TrackPage.tsx same-track Discovery leads_to handler must clear qaFilter and difficultyFilter so the target Q&A is never hidden',
  );
  check(
    'Pillar 7: UI Hygiene',
    'ui:search_page_best_control_syncs_descriptor_prefixes',
    /controlIntentRe\s*=\s*\n\s*\/[^\n]*reqs\?\\\.?\?\|requirements\?\|sections\?\|clauses\?\|safeguards\?\|rules\?/.test(searchPageSrc) &&
      searchPageSrc.includes('hasExplicitControlIntent: hasControlIntent') &&
      searchPageSrc.includes('const listControlsGroup = bestControl ? controlsGroup.filter((r) => r.id !== bestControl.id) : controlsGroup;'),
    'SearchPage.tsx unified controlIntentRe / hasExplicitControlIntent must include singular and plural descriptor prefixes and deduplicate bestControl from listControlsGroup',
  );
  const clipboardHelperSrc = fs.readFileSync(path.join(ROOT, 'site/src/lib/clipboard.ts'), 'utf8');
  const demoViewerSrc = fs.readFileSync(path.join(ROOT, 'site/src/components/DemoViewer.tsx'), 'utf8');
  const labDetailSrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/LabDetailPage.tsx'), 'utf8');
  check(
    'Pillar 7: UI Hygiene',
    'ui:safe_offline_clipboard_helper_used_everywhere',
    clipboardHelperSrc.includes('export async function copyTextToClipboard') &&
      clipboardHelperSrc.includes("document.execCommand('copy')") &&
      demoViewerSrc.includes('copyTextToClipboard(') &&
      !demoViewerSrc.includes('navigator.clipboard') &&
      prepBuilderSrc.includes('copyTextToClipboard(') &&
      !prepBuilderSrc.includes('navigator.clipboard') &&
      prepSheetSrc.includes('copyTextToClipboard(') &&
      !prepSheetSrc.includes('navigator.clipboard') &&
      labDetailSrc.includes('copyTextToClipboard(') &&
      !labDetailSrc.includes('navigator.clipboard'),
    'DemoViewer, PrepBuilderPage, PrepSheetPage, and LabDetailPage must use safe offline copyTextToClipboard() helper with execCommand fallback instead of bare navigator.clipboard.writeText',
  );
  const appSrc = fs.readFileSync(path.join(ROOT, 'site/src/App.tsx'), 'utf8');
  const tracksPageSrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/TracksPage.tsx'), 'utf8');
  const todayPageSrc = fs.readFileSync(path.join(ROOT, 'site/src/pages/TodayPage.tsx'), 'utf8');
  const readinessSrc = fs.readFileSync(path.join(ROOT, 'site/src/lib/readiness.ts'), 'utf8');
  const dataLibSrc = fs.readFileSync(path.join(ROOT, 'site/src/lib/data.ts'), 'utf8');
  check(
    'Pillar 7: UI Hygiene',
    'ui:router_links_and_state_resets',
    !appSrc.includes('href={`#${buildHref') &&
      !appSrc.includes('to={`#${buildHref') &&
      tracksPageSrc.includes('navigate(buildHref(`/track/${track.id}`))') &&
      entitySrc.includes('setExpandedHubs({})') &&
      prepSheetSrc.includes('setShowAllDemos(false)') &&
      prepSheetSrc.includes('setExpandedFrameworks({})') &&
      pulseSrc.includes('summarizeFeaturesNonGa(n.features.filter(') &&
      todayPageSrc.includes('learnedSet.size > 0 ? strings.home.learnContinuePrefix') &&
      todayPageSrc.includes('learnedSet.size / catalog.tracks.length') &&
      todayPageSrc.includes('validMasteredCount') &&
      readinessSrc.includes('sanitizeIdList(') &&
      dataLibSrc.includes('was not found in the offline bundle') &&
      compSrc.includes('<AuditorLensSection key={reg.id}') &&
      compSrc.includes('<AuditorLensSection key={fw.id}') &&
      compSrc.includes('if (loading || (!error && fw?.id !== frameworkId))') &&
      compSrc.includes('if (loading || (!error && regionData?.region !== region))') &&
      compSrc.includes('<RegulationDetailContent key={reg.id}') &&
      labDetailSrc.includes('<LabDetailContent key={lab.key}') &&
      labDetailSrc.includes('copyTimerRef') &&
      prepSheetSrc.includes('copyTimerRef') &&
      prepBuilderSrc.includes('copyTimerRef') &&
      entitySrc.includes('if (loading || (!error && prod?.id !== product))') &&
      entitySrc.includes('<DemoViewer key={demo.id}') &&
      demoViewerSrc.includes('key={`rehearse-step-${demo.id}-${stepIndex}`}') &&
      fs.readFileSync(path.join(ROOT, 'site/src/pages/FlashcardsPage.tsx'), 'utf8').includes(
        'data.cards.some((c) => masteredCards.includes(c.id) || reviewCards.includes(c.id))',
      ) &&
      pulseSrc.includes('<CveCard key={cve.id}') &&
      trackPageSrc.includes('key={track.id}') &&
      !prepBuilderSrc.includes('Built-in OpenShift & Included Operators'),
    'App/TracksPage must use React Router navigation for BackNavBar history.state.idx, CapabilityDetailPage/PrepSheetPage must reset route-local state, TopicPage must filter non_ga_notes by Customer Stack, TodayPage/readiness must deduplicate and bound learnedTracks and masteredCards, data.ts must reject missing offline keys cleanly, and PrepBuilderPage must not hardcode product names',
  );
}
for (const nf of durableNarrativeFiles) {
  const rel = path.relative(ROOT, nf).split(path.sep).join('/');
  const raw = fs.readFileSync(nf, 'utf8');
  const parsed = readYaml(rel);
  // Explicit release-briefing Q&As (intent: whats-new) may cite release versions
  if (rel.includes('/questions/') && parsed?.intent === 'whats-new') continue;
  const dupHits = findNarrativeSpecDuplications(raw);
  check(
    'Pillar 8: Single-Owner Truth',
    `${rel}:no_duplicated_product_specs`,
    dupHits.length === 0,
    dupHits.map((h) => `${h.id} (${h.samples.slice(0, 3).join(', ')}) — ${h.msg}`).join(' | '),
  );
}

// ============================================================================
// Report
// ============================================================================
if (failures.length > 0) {
  console.error(`\nFAIL audit:strict — ${failures.length} objective violation(s) across ${checksRun} checks:\n`);
  for (const f of failures) {
    console.error(`  [${f.pillar}] ${f.id}\n    -> ${f.detail}`);
  }
  process.exit(1);
}

console.log(`PASS audit:strict — 0 violations across ${checksRun} deterministic checks (all 8 pillars).`);
