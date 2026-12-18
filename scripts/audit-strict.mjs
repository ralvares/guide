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
    qo.length === qSlugs.size && qo.every((s) => qSlugs.has(s)),
    `question_order (${qo.length}) does not match 100% of track questions (${qSlugs.size})`,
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
    !/\b(OpenShift|Red Hat|RHEL|RHACS|RHACM|Quay|Keycloak|RHTAS|RHTPA|Lightwell|Conforma|Konflux)\b/i.test(cap.concept ?? ''),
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

// Status promotion gate: any portfolio feature marked status: reviewed MUST have a bound upstream quote in docs/evidence-map.yaml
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
  storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text', 'exact_aliases', 'tier'],
  tokenize: (text) =>
    text
      .toLowerCase()
      .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)/)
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
  'how', 'do', 'does', 'did', 'we', 'i', 'you', 'our', 'can', 'could', 'should', 'would',
  'is', 'are', 'was', 'were', 'be', 'to', 'in', 'on', 'for', 'of', 'the', 'a', 'an',
  'with', 'by', 'from', 'at', 'about', 'that', 'this', 'it', 'my', 'what', 'why', 'when',
  'where', 'who', 'if', 'and', 'or', 'include', 'includes', 'have', 'has', 'get',
]);
const runSearch = (query) => {
  const rawTokens = query.trim().split(/\s+/).filter(Boolean);
  const cleanedTokens =
    rawTokens.length >= 2
      ? rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t.toLowerCase().replace(/[^a-z0-9]/g, '')))
      : rawTokens;
  const effectiveQuery = cleanedTokens.length > 0 ? cleanedTokens.join(' ') : query.trim();
  const qNorm = query.trim().toLowerCase();
  const wantsLab = /\b(lab|labs|workshop|exercise)\b/i.test(qNorm);
  const wantsDemo = /\b(demo|demos|walkthrough)\b/i.test(qNorm);
  const wantsRelease = /\b(new|release|upgrade|whats|what's)\b|\d+\.\d+|\b[2345]\b/i.test(qNorm);
  const hasControlIntent =
    /\b(cis|nist|pci|iso|stig|nerc|cip|cntr-os|control|benchmark|compliance|audit|framework)\b|\b[a-z]{1,4}-\d+(\.\d+)?\b|\b\d+\.\d+\.\d+\b|\ba\.\d+\.\d+\b/i.test(
      qNorm,
    );
  const boostDocument = (id, _term, stored) => {
    const strId = String(id);
    if (strId.startsWith('release:') && !wantsRelease) return 0.55;
    if (stored?.type === 'lab') return wantsLab ? 2.5 : 0.7;
    if (stored?.type === 'demo' && wantsDemo) return 2.5;
    if (stored?.type === 'control' && hasControlIntent && strId.startsWith('control:')) {
      const ctrlKey = strId.slice(strId.lastIndexOf(':') + 1).toLowerCase();
      if (qNorm === ctrlKey || qNorm.endsWith(` ${ctrlKey}`)) return 2.0;
    }
    if (stored?.type === 'product' && strId.startsWith('product:')) {
      if (isExactProductMatch(strId, String(stored.title ?? ''), qNorm, stored.exact_aliases)) return 4.0;
      return 1.5;
    }
    if (stored?.type === 'feature') {
      if (stored.tier === 'core-platform') return 1.65;
      if (stored.tier === 'included-operator') return 1.3;
      if (stored.tier === 'add-on-product' || stored.tier === 'partner-ecosystem') return 0.8;
    }
    if (stored?.type === 'framework') {
      if (
        stored.exact_aliases &&
        String(stored.exact_aliases)
          .split('|')
          .some((a) => a.trim().toLowerCase() === qNorm)
      ) {
        return 3.5;
      }
      return 1.8;
    }
    if (stored?.type === 'regulation' || stored?.type === 'track') return 1.15;
    return 1;
  };
  const opts = {
    boost: { title: 4, aliases: 5, tags: 2, text: 1 },
    prefix: (term) => term.length >= 4,
    fuzzy: (term) => (term.length < 7 ? false : 0.15),
    combineWith: 'AND',
    boostDocument,
  };
  const hits = searchIdx.search(effectiveQuery, opts);
  return hits.length > 0 ? hits : searchIdx.search(effectiveQuery, { ...opts, combineWith: 'OR' });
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
  { q: 'security context', expectTop1: 'term:scc', expectInTop3: 'feature:ocp/scc-restricted', expectHigherThan: ['feature:ocp/scc-restricted', 'question:ai-and-model-security/secure-mcp-servers-and-gateways'] },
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
for (const card of compiledFlashcards.cards ?? []) {
  if (card.id.startsWith('comp:fw:')) {
    check(
      'Pillar 7: Flashcards',
      `card:${card.id}:clean_version_prompt`,
      !/\(vr\d/i.test(card.prompt) && !/\([^)]*\([^)]*\)/.test(card.prompt),
      `Flashcard "${card.id}" has malformed version string in prompt: "${card.prompt}"`,
    );
  }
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
  const hits = runSearch(test.q);
  const ids = hits.slice(0, 5).map((h) => h.id);
  if (test.expectTop1) {
    check('Pillar 7: Search', `query:${test.q}:top1`, ids[0] === test.expectTop1, `Expected #1 ${test.expectTop1}, got [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.expectInTop3) {
    check('Pillar 7: Search', `query:${test.q}:top3`, ids.slice(0, 3).includes(test.expectInTop3), `Expected ${test.expectInTop3} in top 3, got [${ids.slice(0, 3).join(', ')}]`);
  }
  if (test.expectInTop5) {
    check('Pillar 7: Search', `query:${test.q}:top5`, ids.slice(0, 5).includes(test.expectInTop5), `Expected ${test.expectInTop5} in top 5, got [${ids.join(', ')}]`);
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
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'glossary')),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'topics')).filter(
    (f) => path.basename(f) !== 'openshift-5-security-upgrade.yaml',
  ),
  ...walkYamlFiles(path.join(CONTENT_DIR, 'library', 'resources')).filter((f) => {
    const parsedRes = readYaml(path.relative(ROOT, f));
    return parsedRes?.url && !/\/\d+\.\d+(?:\/|$)/.test(String(parsedRes.url));
  }),
];
for (const nf of durableNarrativeFiles) {
  const rel = path.relative(ROOT, nf);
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
