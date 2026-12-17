#!/usr/bin/env node
/**
 * Deterministic Zero-Memory-Reliance Invariant Audit Engine (`npm run audit:strict`).
 * Enforces every structural, compliance, technical, CLI, completeness, hygiene,
 * and search-ranking invariant across ALL 7 pillars of the Red Hat Security Field Guide.
 * Exits 1 on any objective violation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import MiniSearch from 'minisearch';
import { walkYamlFiles } from './lib/yaml-loader.mjs';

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
    // Check compliance_blueprint overlap
    if (c.compliance_blueprint) {
      const platIds = new Set((c.compliance_blueprint.platform_capabilities ?? []).map((x) => x.id));
      for (const a of c.compliance_blueprint.addon_capabilities ?? []) {
        check(
          'Pillar 2: Blueprint',
          `control:${c.id}:no_overlap:${a.id}`,
          !platIds.has(a.id),
          `Capability ${a.id} appears in both platform_capabilities and addon_capabilities`,
        );
      }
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
for (const vf of walkYamlFiles(path.join(IMPORTED_DIR, 'vex'))) {
  const rel = path.relative(ROOT, vf);
  const vex = readYaml(rel);
  check('Pillar 3: VEX', rel, vex.found === true && (vex.products?.length ?? 0) > 0, 'VEX snapshot has found: false or empty products');
}

// ============================================================================
// PILLAR 4: Conversation Tracks & Q&As (Completeness & Anti-Contamination)
// ============================================================================
const FORBIDDEN_TRACK_PRODUCTS = {
  'ai-and-model-security': ['oadp', 'keycloak', 'openshift-virtualization', 'acm'],
  'identity-and-access': ['oadp', 'external-secrets', 'secrets-store-csi'],
  'vulnerability-management': ['compliance-operator'],
};

const trackLabRefs = new Set();
for (const trMeta of catalog.tracks) {
  const tr = readJson(`tracks/${trMeta.id}.json`);
  const rawTrack = readYaml(`content/use-cases/${trMeta.id}/_track.yaml`);
  const qSlugs = new Set(tr.questions.map((q) => q.slug));

  check('Pillar 4: Tracks', `track:${tr.id}:discovery`, (tr.discovery?.length ?? 0) >= 3, 'Track has fewer than 3 discovery questions');
  check('Pillar 4: Tracks', `track:${tr.id}:objections`, (tr.objections?.length ?? 0) >= 3, 'Track has fewer than 3 objections');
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
  check('Pillar 5: Flashcards', `card:${card.id}:non_empty_back`, Boolean(card.answer?.length > 10), 'Flashcard answer is empty/too short');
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
  if (/oc\s+run\b[^\n]*--(requests|limits)\b/.test(cmd)) {
    check('Pillar 6: CLI', id, false, 'Uses removed oc run --requests/--limits flag (removed in K8s 1.24)');
  }
  if (/oc\s+auth\s+can-i\b[^\n]*\bpods\/log\b/.test(cmd)) {
    check('Pillar 6: CLI', id, false, 'Uses pods/log instead of pods --subresource=log');
  }
  if (/oc\s+set\s+volume\b[^\n]*--secret-name/.test(cmd) && !/--type=secret/.test(cmd)) {
    check('Pillar 6: CLI', id, false, 'oc set volume --secret-name is missing --type=secret');
  }
  if (/oc\s+(run|exec)\b[^\n]*--\s*whoami\b/.test(cmd)) {
    check('Pillar 6: CLI', id, false, 'Runs whoami inside container (fails under restricted-v2 arbitrary UID; use id)');
  }
}

for (const df of demoFiles) {
  const rel = path.relative(ROOT, df);
  const demo = readYaml(rel);
  for (const cid of demo.capabilities ?? []) capHasDemo.add(cid);
  if (demo.lab) allDemoLabRefs.add(demo.lab);
  check('Pillar 6: Proofs', `${rel}:minutes`, typeof demo.minutes === 'number' && demo.minutes > 0, 'Demo missing minutes');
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
  if (prod.id === 'openshift-virtualization') {
    check(
      'Pillar 7: Portfolio',
      'product:openshift-virtualization:docs_not_pdf_index',
      !pPage.docs.includes('download_pdf-'),
      'OpenShift Virtualization docs link points to generic OCP PDF index',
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
}

// Releases.yaml: single status: current at index 0
for (const rf of walkYamlFiles(path.join(CONTENT_DIR, 'portfolio')).filter((f) => f.endsWith('releases.yaml'))) {
  const rel = path.relative(ROOT, rf);
  const rData = readYaml(rel);
  const currents = (rData.releases ?? []).filter((r) => r.status === 'current');
  check('Pillar 7: Releases', `${rel}:single_current`, currents.length === 1 && rData.releases[0].status === 'current', 'releases.yaml must have exactly 1 status: current at index 0');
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

// Zero owner rendered in NodeMetaBar.tsx
const metaBarSrc = fs.readFileSync(path.join(ROOT, 'site', 'src', 'components', 'NodeMetaBar.tsx'), 'utf8');
check('Pillar 7: UI', 'no_owner_rendered', !/\{owner\}/.test(metaBarSrc), 'NodeMetaBar.tsx appears to render owner in the UI');

// Golden MiniSearch ranking assertions (exact SearchPage.tsx tokenizer + boost)
const rawIdx = readJson('search-index.json');
const searchIdx = MiniSearch.loadJSON(JSON.stringify(rawIdx), {
  fields: ['title', 'aliases', 'tags', 'text'],
  storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text'],
  tokenize: (text) =>
    text
      .toLowerCase()
      .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)/)
      .filter(Boolean),
});
const searchOpts = { prefix: true, fuzzy: 0.2, boost: { title: 4, aliases: 5, tags: 2, text: 1 } };

// Verify zero raw Markdown in stored search snippets
for (const doc of Object.values(rawIdx.storedFields ?? {})) {
  if (hasRawMarkdown(doc.text)) {
    check('Pillar 7: Search', `search_doc:${doc.route}:no_raw_md`, false, `Raw Markdown leaked into search-index snippet: "${String(doc.text).slice(0, 100)}"`);
  }
}

const searchAssertions = [
  { q: 'pci 6.3', expectTop1: 'control:pci-dss-4:6.3', forbidTop3: 'control:pci-dss-4:3.6' },
  { q: 'nerc cip 007', expectTop1: 'control:nerc-cip:CIP-007-6' },
  { q: 'openshell', expectInTop3: 'feature:openshift-ai/openshell-agent-sandboxing' },
  { q: 'minimal latency overhead', expectTop1: 'question:ai-and-model-security/sandbox-autonomous-ai-agents-openshell' },
  { q: 'spire', expectTop1: 'product:ztwim' },
  { q: 'lightwell', expectTop1: 'product:lightwell' },
  { q: 'trusted libraries', expectTop1: 'product:trusted-libraries' },
  { q: 'vm vulnerability', expectTop1: 'feature:rhacs/vm-vulnerability-management' },
  { q: 'kata', expectInTop5: 'product:sandboxed-containers' },
];

for (const test of searchAssertions) {
  const hits = searchIdx.search(test.q, searchOpts);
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
  if (test.forbidTop3) {
    check('Pillar 7: Search', `query:${test.q}:forbid`, !ids.slice(0, 3).includes(test.forbidTop3), `Forbidden hit ${test.forbidTop3} appeared in top 3: [${ids.slice(0, 3).join(', ')}]`);
  }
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

console.log(`PASS audit:strict — 0 violations across ${checksRun} deterministic checks (all 7 pillars).`);
