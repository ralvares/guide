import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { didYouMean, findLine, parseStrictYaml, verifyImportedHeader, walkYamlFiles } from './lib/yaml-loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCHEMAS_DIR = path.join(ROOT, 'schemas');

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CVE_RE = /^CVE-\d{4}-\d{4,}$/;

function classifyContentFile(rel) {
  if (rel === '_vocab/stages.yaml') return { kind: 'vocab', sub: 'stages', schema: 'vocab-stages.schema.json' };
  if (rel === '_vocab/maturity.yaml') return { kind: 'vocab', sub: 'maturity', schema: 'vocab-maturity.schema.json' };
  if (rel === '_vocab/resolution.yaml') return { kind: 'vocab', sub: 'resolution', schema: 'vocab-resolution.schema.json' };
  if (rel === '_vocab/intents.yaml') return { kind: 'vocab', sub: 'intents', schema: 'vocab-intents.schema.json' };
  if (rel === '_vocab/domains.yaml') return { kind: 'vocab', sub: 'domains', schema: 'vocab-domains.schema.json' };
  if (rel === '_vocab/tags.yaml') return { kind: 'vocab', sub: 'tags', schema: 'vocab-tags.schema.json' };
  if (rel === '_vocab/components.yaml') return { kind: 'vocab', sub: 'components', schema: 'vocab-components.schema.json' };
  if (rel === '_vocab/link-types.yaml') return { kind: 'vocab', sub: 'link_types', schema: 'vocab-link-types.schema.json' };

  let m;
  if ((m = rel.match(/^people\/segments\/([^/]+)\.yaml$/))) return { kind: 'segment', id: m[1], schema: 'segment.schema.json' };
  if ((m = rel.match(/^people\/audiences\/([^/]+)\.yaml$/))) return { kind: 'audience', id: m[1], schema: 'audience.schema.json' };
  if ((m = rel.match(/^portfolio\/([^/]+)\/_product\.yaml$/))) return { kind: 'product', id: m[1], schema: 'product.schema.json' };
  if ((m = rel.match(/^portfolio\/([^/]+)\/releases\.yaml$/))) return { kind: 'releases', product: m[1], id: m[1], schema: 'releases.schema.json' };
  if ((m = rel.match(/^portfolio\/([^/]+)\/features\/([^/]+)\.yaml$/))) return { kind: 'feature', product: m[1], slug: m[2], id: `${m[1]}/${m[2]}`, schema: 'feature.schema.json' };
  if (rel === 'learn/labs.yaml') return { kind: 'labs', schema: 'labs.schema.json' };
  if ((m = rel.match(/^compliance\/hubs\/([^/]+)\.yaml$/))) return { kind: 'hub', id: m[1], schema: 'hub.schema.json' };
  if ((m = rel.match(/^compliance\/frameworks\/([^/]+)\/_framework\.yaml$/))) return { kind: 'framework', id: m[1], schema: 'framework.schema.json' };
  if ((m = rel.match(/^compliance\/frameworks\/([^/]+)\/controls\.yaml$/))) return { kind: 'controls', framework: m[1], schema: 'controls.schema.json' };
  if ((m = rel.match(/^compliance\/regulations\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'regulation', region: m[1], slug: m[2], id: `${m[1]}/${m[2]}`, schema: 'regulation.schema.json' };
  if ((m = rel.match(/^capabilities\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'capability', domain: m[1], id: m[2], schema: 'capability.schema.json' };
  if ((m = rel.match(/^gaps\/([^/]+)\.yaml$/))) return { kind: 'gap', id: m[1], schema: 'gap.schema.json' };
  if (rel === 'proof/manual-rules.yaml') return { kind: 'manual_rules', schema: 'manual-rules.schema.json' };
  if ((m = rel.match(/^proof\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'demo', domain: m[1], id: m[2], schema: 'demo.schema.json' };
  if ((m = rel.match(/^use-cases\/([^/]+)\/_track\.yaml$/))) return { kind: 'track', id: m[1], schema: 'track.schema.json' };
  if ((m = rel.match(/^use-cases\/([^/]+)\/questions\/([^/]+)\.yaml$/))) return { kind: 'question', track: m[1], slug: m[2], id: `${m[1]}/${m[2]}`, schema: 'question.schema.json' };
  if ((m = rel.match(/^library\/topics\/([^/]+)\.yaml$/))) return { kind: 'topic', id: m[1], schema: 'topic.schema.json' };
  if ((m = rel.match(/^library\/glossary\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'term', letter: m[1], id: m[2], schema: 'term.schema.json' };
  if ((m = rel.match(/^library\/resources\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'resource', resKind: m[1], id: m[2], schema: 'resource.schema.json' };
  if (rel === 'pulse/_sources.yaml') return { kind: 'pulse_sources', schema: 'imported/pulse-sources.schema.json' };
  if ((m = rel.match(/^pulse\/cves\/(\d{4})\/([^/]+)\.yaml$/))) return { kind: 'cve', year: m[1], id: m[2], schema: 'cve.schema.json' };
  if ((m = rel.match(/^pulse\/news\/(\d{4})\/(\d{2})\/([^/]+)\.yaml$/))) return { kind: 'news', year: m[1], month: m[2], id: m[3], schema: 'news.schema.json' };
  return null;
}

function classifyImportedFile(rel) {
  if (rel === 'compliance-operator/rules.yaml') return { kind: 'co_rules', schema: 'imported/compliance-operator-rules.schema.json', checksum: true };
  if (rel === 'mitre/attack-containers.yaml') return { kind: 'mitre', schema: 'imported/mitre-attack.schema.json', checksum: true };
  if (rel === 'crosswalks/_sources.yaml') return { kind: 'crosswalks_sources', schema: 'imported/crosswalks-sources.schema.json', checksum: false };
  if (/^crosswalks\/[^/]+\.yaml$/.test(rel)) return { kind: 'crosswalk', schema: 'imported/crosswalks.schema.json', checksum: true };
  if (rel === 'docs/_sources.yaml') return { kind: 'docs_sources', schema: 'imported/docs-sources.schema.json', checksum: false };
  let m;
  if ((m = rel.match(/^docs\/([^/]+)\/([^/]+)\.yaml$/))) return { kind: 'docs', product: m[1], version: m[2], schema: 'imported/docs.schema.json', checksum: true };
  if ((m = rel.match(/^vex\/(\d{4})\/([^/]+)\.yaml$/))) return { kind: 'vex', year: m[1], cve: m[2], schema: 'imported/vex.schema.json', checksum: true };
  return null;
}

function formatAjvError(err, data) {
  const field = err.instancePath ? err.instancePath.replace(/^\//, '').replace(/\//g, '.') : '(root)';
  if (err.keyword === 'additionalProperties') {
    const bad = err.params.additionalProperty;
    return `unknown field "${bad}" (use an x-${bad} field for experimental data, or check spelling)`;
  }
  if (err.keyword === 'required') {
    return `missing required field "${err.params.missingProperty}"`;
  }
  if (err.keyword === 'type') {
    if (err.params.type === 'array') {
      const val = field !== '(root)' ? field.split('.').reduce((o, k) => o?.[k], data) : data;
      return `${field} must be a list, write ${field}: [${val ?? '...'}]`;
    }
    if (err.params.type === 'string') {
      return `${field} must be a quoted string (e.g. "4.10" or "2026-01-01")`;
    }
    return `${field} ${err.message}`;
  }
  if (err.keyword === 'enum') {
    return `${field} must be one of: ${err.params.allowedValues.join(', ')}`;
  }
  if (err.keyword === 'anyOf') {
    return `must satisfy at least one required combination (e.g. docs_ref or docs; questions or capabilities)`;
  }
  return `${field} ${err.message}`;
}

export function validateRepository({
  contentDir = path.join(ROOT, 'content'),
  importedDir = path.join(ROOT, 'imported'),
  issueFormPath = path.join(ROOT, '.github', 'ISSUE_TEMPLATE', 'add-question.yml'),
  checkIssueForm = true,
  now = new Date(),
} = {}) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const schemaCache = new Map();

  function getValidator(schemaRel) {
    if (!schemaCache.has(schemaRel)) {
      const raw = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, schemaRel), 'utf8'));
      schemaCache.set(schemaRel, ajv.compile(raw));
    }
    return schemaCache.get(schemaRel);
  }

  const errors = [];
  const warnings = [];

  const addError = (file, line, msg) => errors.push({ file, line, message: msg });
  const addWarning = (file, line, msg) => warnings.push({ file, line, message: msg });

  // Parsed store
  const store = {
    vocab: { stages: [], maturity: [], resolution: [], intents: [], domains: [], tags: [], components: [], link_types: [] },
    segments: new Map(),
    audiences: new Map(),
    products: new Map(),
    releases: new Map(),
    features: new Map(),
    labs: new Map(),
    hubs: new Map(),
    frameworks: new Map(),
    controls: new Map(), // `${fw}:${key}`
    regulations: new Map(),
    capabilities: new Map(),
    gaps: new Map(),
    demos: new Map(),
    manual_rules: [],
    tracks: new Map(),
    questions: new Map(),
    topics: new Map(),
    terms: new Map(),
    resources: new Map(),
    cves: new Map(),
    news: new Map(),
    // Imported
    co_rules: new Map(),
    mitre: new Map(),
    docs: new Map(), // `${product}-${version}:${id}`
    vex: new Map(),
  };

  function checkFilenameId(relDisplay, id, isCve = false) {
    if (isCve) {
      if (!CVE_RE.test(id)) addError(relDisplay, 1, `CVE file name "${id}" must match CVE-YYYY-NNNN+`);
    } else {
      if (id.length > 60) addError(relDisplay, 1, `file name "${id}" exceeds 60 characters`);
      if (!KEBAB_RE.test(id)) addError(relDisplay, 1, `file name "${id}" must be lowercase kebab-case ASCII`);
    }
  }

  // 1. Parse & schema-check content/
  const contentFiles = walkYamlFiles(contentDir);
  for (const full of contentFiles) {
    const rel = path.relative(contentDir, full).split(path.sep).join('/');
    const displayFile = path.relative(ROOT, full).split(path.sep).join('/');
    const cls = classifyContentFile(rel);
    if (!cls) {
      addError(displayFile, 1, `file path "${rel}" does not match any folder in docs/yaml-reference.md`);
      continue;
    }

    const parsed = parseStrictYaml(full);
    if (parsed.errors.length > 0) {
      for (const e of parsed.errors) addError(displayFile, e.line, e.message);
      continue;
    }

    const validate = getValidator(cls.schema);
    if (!validate(parsed.data)) {
      for (const err of validate.errors) {
        const segs = err.instancePath ? err.instancePath.split('/').filter(Boolean) : [];
        if (err.keyword === 'additionalProperties') segs.push(err.params.additionalProperty);
        const line = findLine(parsed.doc, parsed.lineCounter, segs);
        addError(displayFile, line, formatAjvError(err, parsed.data));
      }
      continue;
    }

    const record = { ...cls, file: displayFile, rel, data: parsed.data, doc: parsed.doc, lineCounter: parsed.lineCounter };

    if (cls.kind === 'vocab') {
      const seenKeys = new Set();
      for (let i = 0; i < parsed.data.length; i++) {
        const k = parsed.data[i].key;
        if (seenKeys.has(k)) {
          addError(displayFile, findLine(parsed.doc, parsed.lineCounter, [i, 'key']), `duplicate vocabulary key "${k}"`);
        }
        seenKeys.add(k);
      }
      store.vocab[cls.sub] = parsed.data;
    } else if (cls.kind === 'labs') {
      for (let i = 0; i < parsed.data.length; i++) {
        const entry = parsed.data[i];
        if (store.labs.has(entry.key)) {
          addError(displayFile, findLine(parsed.doc, parsed.lineCounter, [i, 'key']), `duplicate lab key "${entry.key}"`);
        }
        store.labs.set(entry.key, { ...record, index: i, entry });
      }
    } else if (cls.kind === 'controls') {
      for (let i = 0; i < parsed.data.length; i++) {
        const entry = parsed.data[i];
        const cid = `${cls.framework}:${entry.key}`;
        if (store.controls.has(cid)) {
          addError(displayFile, findLine(parsed.doc, parsed.lineCounter, [i, 'key']), `duplicate control key "${entry.key}" in framework "${cls.framework}"`);
        }
        store.controls.set(cid, { ...record, id: cid, index: i, entry });
      }
    } else if (cls.kind === 'manual_rules') {
      store.manual_rules = parsed.data.map((entry, index) => ({ ...record, index, entry }));
    } else if (cls.kind === 'releases') {
      if (parsed.data.product !== cls.product) {
        addError(displayFile, findLine(parsed.doc, parsed.lineCounter, ['product']), `releases.yaml product "${parsed.data.product}" must match folder "${cls.product}"`);
      } else {
        store.releases.set(cls.product, record);
      }
    } else if (cls.kind === 'pulse_sources') {
      // validated by schema
    } else {
      const kindToStoreKey = {
        segment: 'segments',
        audience: 'audiences',
        product: 'products',
        feature: 'features',
        hub: 'hubs',
        framework: 'frameworks',
        regulation: 'regulations',
        capability: 'capabilities',
        gap: 'gaps',
        demo: 'demos',
        track: 'tracks',
        question: 'questions',
        topic: 'topics',
        term: 'terms',
        resource: 'resources',
        cve: 'cves',
        news: 'news',
      };
      const targetMap = store[kindToStoreKey[cls.kind]];
      const checkId = cls.slug ?? cls.id;
      checkFilenameId(displayFile, cls.kind === 'cve' ? cls.id : checkId, cls.kind === 'cve');
      if (targetMap.has(cls.id)) {
        const existing = targetMap.get(cls.id);
        addError(displayFile, 1, `duplicate ${cls.kind} ID "${cls.id}" (already defined in ${existing.file})`);
      } else {
        targetMap.set(cls.id, record);
      }
    }
  }

  // 2. Parse, checksum-check & schema-check imported/
  const importedFiles = walkYamlFiles(importedDir);
  for (const full of importedFiles) {
    const rel = path.relative(importedDir, full).split(path.sep).join('/');
    const displayFile = path.relative(ROOT, full).split(path.sep).join('/');
    const cls = classifyImportedFile(rel);
    if (!cls) {
      addError(displayFile, 1, `imported file path "${rel}" does not match docs/yaml-reference.md section 17`);
      continue;
    }

    if (cls.checksum) {
      const hdr = verifyImportedHeader(full);
      if (!hdr.ok) {
        addError(displayFile, hdr.line, hdr.message);
        continue;
      }
    }

    const parsed = parseStrictYaml(full);
    if (parsed.errors.length > 0) {
      for (const e of parsed.errors) addError(displayFile, e.line, e.message);
      continue;
    }

    const validate = getValidator(cls.schema);
    if (!validate(parsed.data)) {
      for (const err of validate.errors) {
        const segs = err.instancePath ? err.instancePath.split('/').filter(Boolean) : [];
        const line = findLine(parsed.doc, parsed.lineCounter, segs);
        addError(displayFile, line, formatAjvError(err, parsed.data));
      }
      continue;
    }

    if (cls.kind === 'co_rules') {
      for (const r of parsed.data) store.co_rules.set(r.name, r);
    } else if (cls.kind === 'mitre') {
      for (const t of parsed.data) store.mitre.set(t.id, t);
    } else if (cls.kind === 'docs') {
      if (!cls.version.endsWith('-whats-new')) {
        for (const topic of parsed.data) {
          store.docs.set(`${cls.product}-${cls.version}:${topic.id}`, topic);
        }
      }
    } else if (cls.kind === 'vex') {
      if (parsed.data.cve !== cls.cve) {
        addError(displayFile, findLine(parsed.doc, parsed.lineCounter, ['cve']), `VEX cve field "${parsed.data.cve}" does not match file name "${cls.cve}"`);
      }
      store.vex.set(cls.cve, { file: displayFile, year: cls.year, data: parsed.data });
    }
  }

  // Build lookup sets
  const vocabSets = {
    stages: new Set(store.vocab.stages.map((x) => x.key)),
    maturity: new Set(store.vocab.maturity.map((x) => x.key)),
    resolution: new Set(store.vocab.resolution.map((x) => x.key)),
    intents: new Set(store.vocab.intents.map((x) => x.key)),
    domains: new Set(store.vocab.domains.map((x) => x.key)),
    tags: new Set(store.vocab.tags.map((x) => x.key)),
    components: new Set(store.vocab.components.map((x) => x.key)),
    link_types: new Set(store.vocab.link_types.map((x) => x.key)),
  };

  function checkRef(rec, pathSegs, value, validSet, typeLabel, { forbidCrossIndustry = false } = {}) {
    if (forbidCrossIndustry && value === 'cross-industry') {
      addError(rec.file, findLine(rec.doc, rec.lineCounter, pathSegs), `nothing may list "cross-industry" (it means no segment filter)`);
      return false;
    }
    if (!validSet.has(value)) {
      const hint = didYouMean(value, [...validSet]);
      const suffix = hint ? `. Did you mean "${hint}"?` : '';
      addError(rec.file, findLine(rec.doc, rec.lineCounter, pathSegs), `${typeLabel} "${value}" does not exist${suffix}`);
      return false;
    }
    return true;
  }

  function checkCommon(rec) {
    const d = rec.data;
    if (d.tags) {
      d.tags.forEach((t, i) => checkRef(rec, ['tags', i], t, vocabSets.tags, 'tag'));
    }
    if (d.links) {
      d.links.forEach((l, i) => checkRef(rec, ['links', i, 'type'], l.type, vocabSets.link_types, 'link type'));
    }
    // Stale check (> 6 months = 183 days)
    if (d.status === 'reviewed' && d.reviewed) {
      const revDate = new Date(`${d.reviewed}T00:00:00Z`);
      const diffDays = (now.getTime() - revDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 183) {
        addWarning(rec.file, findLine(rec.doc, rec.lineCounter, ['reviewed']), `reviewed date "${d.reviewed}" is older than 6 months (Review due)`);
      }
    }
  }

  function checkReviewedPointer(rec, pathSegs, targetRec, label) {
    if (rec.data.status === 'reviewed' && targetRec && targetRec.data?.status === 'draft') {
      addWarning(rec.file, findLine(rec.doc, rec.lineCounter, pathSegs), `reviewed file points to draft ${label} "${targetRec.id}"`);
    }
  }

  // 3. Cross-reference and domain rules
  const segmentIds = new Set(store.segments.keys());
  const audienceIds = new Set(store.audiences.keys());
  const productIds = new Set(store.products.keys());
  const featureIds = new Set(store.features.keys());
  const labIds = new Set(store.labs.keys());
  const hubIds = new Set(store.hubs.keys());
  const frameworkIds = new Set(store.frameworks.keys());
  const regulationIds = new Set(store.regulations.keys());
  const capabilityIds = new Set(store.capabilities.keys());
  const gapIds = new Set(store.gaps.keys());
  const demoIds = new Set(store.demos.keys());
  const trackIds = new Set(store.tracks.keys());
  const questionIds = new Set(store.questions.keys());
  const topicIds = new Set(store.topics.keys());
  const termIds = new Set(store.terms.keys());
  const cveIds = new Set(store.cves.keys());

  for (const rec of store.segments.values()) checkCommon(rec);
  for (const rec of store.audiences.values()) checkCommon(rec);
  for (const rec of store.products.values()) checkCommon(rec);
  for (const [prodId, rec] of store.releases.entries()) {
    if (!productIds.has(prodId)) {
      addError(rec.file, 1, `releases.yaml belongs to unknown product folder "${prodId}" (missing _product.yaml)`);
    }
  }

  // Features
  for (const rec of store.features.values()) {
    checkCommon(rec);
    if (!productIds.has(rec.product)) {
      addError(rec.file, 1, `feature belongs to unknown product folder "${rec.product}" (missing _product.yaml)`);
    }
    rec.data.stages.forEach((s, i) => checkRef(rec, ['stages', i], s, vocabSets.stages, 'stage'));
    checkRef(rec, ['maturity'], rec.data.maturity, vocabSets.maturity, 'maturity');
    if (rec.data.docs_ref && store.docs.size > 0 && !store.docs.has(rec.data.docs_ref)) {
      addError(rec.file, findLine(rec.doc, rec.lineCounter, ['docs_ref']), `docs_ref "${rec.data.docs_ref}" does not exist in imported/docs/`);
    }
  }

  // Labs
  for (const l of store.labs.values()) {
    if (l.entry.audiences) {
      l.entry.audiences.forEach((a, i) => checkRef(l, [l.index, 'audiences', i], a, audienceIds, 'audience'));
    }
  }

  // Hubs, Frameworks, Controls, Regulations
  for (const rec of store.hubs.values()) checkCommon(rec);
  for (const rec of store.frameworks.values()) checkCommon(rec);
  for (const c of store.controls.values()) {
    if (!frameworkIds.has(c.framework)) {
      addError(c.file, 1, `controls.yaml belongs to framework "${c.framework}" missing _framework.yaml`);
    }
    checkRef(c, [c.index, 'hub'], c.entry.hub, hubIds, 'hub');
    if (c.entry.resolution) {
      checkRef(c, [c.index, 'resolution'], c.entry.resolution, vocabSets.resolution, 'resolution');
    }
  }
  for (const rec of store.regulations.values()) {
    checkCommon(rec);
    rec.data.segments.forEach((s, i) => checkRef(rec, ['segments', i], s, segmentIds, 'segment', { forbidCrossIndustry: true }));
    rec.data.hubs.forEach((h, i) => checkRef(rec, ['hubs', i], h, hubIds, 'hub'));
    checkRef(rec, ['resolution'], rec.data.resolution, vocabSets.resolution, 'resolution');
  }

  // Gaps
  for (const rec of store.gaps.values()) checkCommon(rec);

  // Demos (build capability -> demos index first)
  const demosByCap = new Map();
  for (const rec of store.demos.values()) {
    checkCommon(rec);
    if (!vocabSets.domains.has(rec.domain)) {
      addError(rec.file, 1, `demo sorting folder "${rec.domain}" is not a valid domain in content/_vocab/domains.yaml`);
    }
    rec.data.capabilities.forEach((c, i) => {
      if (checkRef(rec, ['capabilities', i], c, capabilityIds, 'capability')) {
        checkReviewedPointer(rec, ['capabilities', i], store.capabilities.get(c), 'capability');
        if (!demosByCap.has(c)) demosByCap.set(c, []);
        demosByCap.get(c).push(rec);
      }
    });
    rec.data.audiences.forEach((a, i) => checkRef(rec, ['audiences', i], a, audienceIds, 'audience'));
    if (rec.data.lab) checkRef(rec, ['lab'], rec.data.lab, labIds, 'lab');
  }

  // Manual rules
  const resolvedManualRules = new Set();
  for (const m of store.manual_rules) {
    resolvedManualRules.add(m.entry.rule);
    if (store.co_rules.size > 0 && !store.co_rules.has(m.entry.rule)) {
      addError(m.file, findLine(m.doc, m.lineCounter, [m.index, 'rule']), `manual rule "${m.entry.rule}" not found in imported/compliance-operator/rules.yaml`);
    }
    if (m.entry.capability) {
      checkRef(m, [m.index, 'capability'], m.entry.capability, capabilityIds, 'capability');
    }
  }
  for (const r of store.co_rules.values()) {
    if (r.manual && !resolvedManualRules.has(r.name)) {
      addWarning('content/proof/manual-rules.yaml', 1, `manual Compliance Operator rule "${r.name}" has no resolution entry`);
    }
  }

  // Capabilities
  const validNotApplicable = new Set([...frameworkIds, ...regulationIds, ...vocabSets.intents]);
  for (const rec of store.capabilities.values()) {
    checkCommon(rec);
    if (!vocabSets.domains.has(rec.domain)) {
      addError(rec.file, 1, `capability sorting folder "${rec.domain}" is not a valid domain in content/_vocab/domains.yaml`);
    }
    rec.data.features.forEach((f, i) => {
      if (checkRef(rec, ['features', i], f, featureIds, 'feature')) {
        checkReviewedPointer(rec, ['features', i], store.features.get(f), 'feature');
      }
    });
    if (rec.data.hubs) {
      rec.data.hubs.forEach((h, i) => checkRef(rec, ['hubs', i, 'hub'], h.hub, hubIds, 'hub'));
    } else if (rec.data.status === 'draft') {
      addWarning(rec.file, 1, `draft capability "${rec.id}" has no hub`);
    }
    if (rec.data.gaps) rec.data.gaps.forEach((g, i) => checkRef(rec, ['gaps', i], g, gapIds, 'gap'));
    if (rec.data.labs) rec.data.labs.forEach((l, i) => checkRef(rec, ['labs', i], l, labIds, 'lab'));
    if (rec.data.mitigates && store.mitre.size > 0) {
      rec.data.mitigates.forEach((t, i) => checkRef(rec, ['mitigates', i], t, new Set(store.mitre.keys()), 'MITRE ATT&CK technique'));
    }
    if (rec.data.not_applicable) {
      rec.data.not_applicable.forEach((na, i) => checkRef(rec, ['not_applicable', i, 'to'], na.to, validNotApplicable, 'framework, regulation, or intent'));
    }
    if (rec.data.status === 'reviewed') {
      if (!demosByCap.has(rec.id) && !rec.data.not_demonstrable) {
        addError(rec.file, 1, `reviewed capability "${rec.id}" must have at least one demo or walkthrough pointing to it (or set not_demonstrable)`);
      }
    }
  }

  // Tracks & Questions
  const questionsByTrack = new Map();
  const seenQuestionTexts = new Map();

  for (const rec of store.questions.values()) {
    checkCommon(rec);
    if (!trackIds.has(rec.track)) {
      addError(rec.file, 1, `question belongs to unknown track folder "${rec.track}" (missing _track.yaml)`);
    } else {
      if (!questionsByTrack.has(rec.track)) questionsByTrack.set(rec.track, []);
      questionsByTrack.get(rec.track).push(rec);
    }

    const normText = rec.data.text.trim().toLowerCase();
    if (seenQuestionTexts.has(normText)) {
      addError(rec.file, findLine(rec.doc, rec.lineCounter, ['text']), `duplicate question text (same as ${seenQuestionTexts.get(normText)})`);
    } else {
      seenQuestionTexts.set(normText, rec.file);
    }

    const trackRec = store.tracks.get(rec.track);
    rec.data.capabilities.forEach((c, i) => {
      if (checkRef(rec, ['capabilities', i], c, capabilityIds, 'capability')) {
        const capRec = store.capabilities.get(c);
        checkReviewedPointer(rec, ['capabilities', i], capRec, 'capability');
        if (trackRec?.data.status === 'reviewed') {
          if (!capRec.data.hubs || capRec.data.hubs.length === 0 || !capRec.data.outcomes || (!demosByCap.has(c) && !capRec.data.not_demonstrable)) {
            addError(rec.file, findLine(rec.doc, rec.lineCounter, ['capabilities', i]), `capability "${c}" is used in reviewed track "${rec.track}" and must have hubs, outcomes, and at least one demo (or not_demonstrable)`);
          }
        }
      }
    });
    checkRef(rec, ['intent'], rec.data.intent, vocabSets.intents, 'intent');
    if (rec.data.audiences) {
      for (const aud of Object.keys(rec.data.audiences)) {
        checkRef(rec, ['audiences', aud], aud, audienceIds, 'audience');
      }
    }
    if (rec.data.demo) {
      if (checkRef(rec, ['demo'], rec.data.demo, demoIds, 'demo')) {
        const demoRec = store.demos.get(rec.data.demo);
        const overlaps = demoRec.data.capabilities.some((c) => rec.data.capabilities.includes(c));
        if (!overlaps) {
          addWarning(rec.file, findLine(rec.doc, rec.lineCounter, ['demo']), `pinned demo "${rec.data.demo}" shares no capability with this question`);
        }
      }
    }
    if (rec.data.segments) {
      rec.data.segments.forEach((s, i) => checkRef(rec, ['segments', i], s, segmentIds, 'segment', { forbidCrossIndustry: true }));
    }
    if (rec.data.segment_notes) {
      for (const seg of Object.keys(rec.data.segment_notes)) {
        checkRef(rec, ['segment_notes', seg], seg, segmentIds, 'segment', { forbidCrossIndustry: true });
      }
    }
  }

  for (const rec of store.tracks.values()) {
    checkCommon(rec);
    const trackQs = questionsByTrack.get(rec.id) ?? [];
    const trackSlugs = new Set(trackQs.map((q) => q.slug));

    if (rec.data.featured_for) {
      rec.data.featured_for.forEach((s, i) => checkRef(rec, ['featured_for', i], s, segmentIds, 'segment', { forbidCrossIndustry: true }));
    }
    if (rec.data.question_order) {
      rec.data.question_order.forEach((slug, i) => checkRef(rec, ['question_order', i], slug, trackSlugs, `question slug in track "${rec.id}"`));
    }
    if (rec.data.gaps) rec.data.gaps.forEach((g, i) => checkRef(rec, ['gaps', i], g, gapIds, 'gap'));
    if (rec.data.labs) rec.data.labs.forEach((l, i) => checkRef(rec, ['labs', i], l, labIds, 'lab'));
    if (rec.data.segment_notes) {
      for (const seg of Object.keys(rec.data.segment_notes)) {
        checkRef(rec, ['segment_notes', seg], seg, segmentIds, 'segment', { forbidCrossIndustry: true });
      }
    }
    if (rec.data.discovery) {
      rec.data.discovery.forEach((d, i) => {
        d.leads_to.forEach((qid, j) => checkRef(rec, ['discovery', i, 'leads_to', j], qid, questionIds, 'question'));
      });
    }
    if (rec.data.objections) {
      rec.data.objections.forEach((o, i) => {
        o.audiences.forEach((a, j) => checkRef(rec, ['objections', i, 'audiences', j], a, audienceIds, 'audience'));
      });
    }

    // Track warnings
    if (trackQs.length < 10) {
      addWarning(rec.file, 1, `track "${rec.id}" has fewer than 10 questions (${trackQs.length})`);
    }
    let hasRehearsed = false;
    const audOverrideCounts = new Map();
    for (const q of trackQs) {
      for (const cap of q.data.capabilities) {
        const capDemos = demosByCap.get(cap) ?? [];
        if (capDemos.some((d) => Boolean(d.data.rehearsed))) hasRehearsed = true;
      }
      if (q.data.audiences) {
        for (const a of Object.keys(q.data.audiences)) {
          audOverrideCounts.set(a, (audOverrideCounts.get(a) ?? 0) + 1);
        }
      }
    }
    if (!hasRehearsed) {
      addWarning(rec.file, 1, `track "${rec.id}" has no rehearsed demo`);
    }
    if (trackQs.length > 0) {
      for (const [aud, count] of audOverrideCounts.entries()) {
        if (count > trackQs.length / 3) {
          addWarning(rec.file, 1, `more than a third of track "${rec.id}" questions (${count}/${trackQs.length}) override audience "${aud}"`);
        }
      }
    }
  }

  // Topics, Terms, Resources
  for (const rec of store.topics.values()) {
    checkCommon(rec);
    if (rec.data.questions) rec.data.questions.forEach((q, i) => checkRef(rec, ['questions', i], q, questionIds, 'question'));
    if (rec.data.capabilities) rec.data.capabilities.forEach((c, i) => checkRef(rec, ['capabilities', i], c, capabilityIds, 'capability'));
  }

  for (const rec of store.terms.values()) {
    checkCommon(rec);
    const first = rec.id[0];
    const expectedFolder = /[0-9]/.test(first) ? '0-9' : first;
    if (rec.letter !== expectedFolder) {
      addError(rec.file, 1, `glossary term "${rec.id}" is in folder "${rec.letter}" instead of "${expectedFolder}"`);
    }
    if (rec.data.see_also) rec.data.see_also.forEach((t, i) => checkRef(rec, ['see_also', i], t, termIds, 'glossary term'));
  }

  for (const rec of store.resources.values()) {
    checkCommon(rec);
    if (!vocabSets.link_types.has(rec.resKind)) {
      addError(rec.file, 1, `resource sorting folder "${rec.resKind}" is not a valid key in content/_vocab/link-types.yaml`);
    }
    if (rec.data.topics) rec.data.topics.forEach((t, i) => checkRef(rec, ['topics', i], t, topicIds, 'topic'));
    if (rec.data.tracks) rec.data.tracks.forEach((t, i) => checkRef(rec, ['tracks', i], t, trackIds, 'track'));
    if (rec.data.products) rec.data.products.forEach((p, i) => checkRef(rec, ['products', i], p, productIds, 'product'));
    if (rec.data.audiences) rec.data.audiences.forEach((a, i) => checkRef(rec, ['audiences', i], a, audienceIds, 'audience'));
  }

  // CVEs & News
  const referencedCves = new Set();
  for (const rec of store.news.values()) {
    checkCommon(rec);
    const [dateY, dateM] = rec.data.date.split('-');
    if (dateY !== rec.year || dateM !== rec.month) {
      addError(rec.file, findLine(rec.doc, rec.lineCounter, ['date']), `news date "${rec.data.date}" does not match folder "${rec.year}/${rec.month}"`);
    }
    if (rec.data.answer_with.questions) {
      rec.data.answer_with.questions.forEach((q, i) => checkRef(rec, ['answer_with', 'questions', i], q, questionIds, 'question'));
    }
    if (rec.data.answer_with.capabilities) {
      rec.data.answer_with.capabilities.forEach((c, i) => checkRef(rec, ['answer_with', 'capabilities', i], c, capabilityIds, 'capability'));
    }
    if (rec.data.topics) rec.data.topics.forEach((t, i) => checkRef(rec, ['topics', i], t, topicIds, 'topic'));
    if (rec.data.segments) {
      rec.data.segments.forEach((s, i) => checkRef(rec, ['segments', i], s, segmentIds, 'segment', { forbidCrossIndustry: true }));
    }
    if (rec.data.audiences) {
      for (const aud of Object.keys(rec.data.audiences)) {
        checkRef(rec, ['audiences', aud], aud, audienceIds, 'audience');
      }
    }
    if (rec.data.cves) {
      rec.data.cves.forEach((cveId, i) => {
        if (checkRef(rec, ['cves', i], cveId, cveIds, 'CVE')) {
          referencedCves.add(cveId);
        }
        if (!store.vex.has(cveId)) {
          const yr = cveId.split('-')[1] ?? 'YYYY';
          addError(rec.file, findLine(rec.doc, rec.lineCounter, ['cves', i]), `missing VEX snapshot imported/vex/${yr}/${cveId}.yaml (run: npm run import:vex -- ${cveId})`);
        }
      });
    }
  }

  for (const rec of store.cves.values()) {
    checkCommon(rec);
    const cveYear = rec.id.split('-')[1];
    if (cveYear !== rec.year) {
      addError(rec.file, 1, `CVE "${rec.id}" is in year folder "${rec.year}" instead of "${cveYear}"`);
    }
    checkRef(rec, ['component'], rec.data.component, vocabSets.components, 'component');
    if (rec.data.demos) rec.data.demos.forEach((d, i) => checkRef(rec, ['demos', i], d, demoIds, 'demo'));
    if (!referencedCves.has(rec.id)) {
      addError(rec.file, 1, `CVE "${rec.id}" is not listed in any news item's cves field`);
    }
  }

  // Duplicate display name/title warnings per type
  const dupCheckTypes = [
    ['segments', 'name'],
    ['audiences', 'name'],
    ['products', 'name'],
    ['hubs', 'name'],
    ['frameworks', 'name'],
    ['regulations', 'name'],
    ['capabilities', 'name'],
    ['gaps', 'name'],
    ['demos', 'title'],
    ['tracks', 'name'],
    ['topics', 'name'],
    ['terms', 'term'],
    ['resources', 'title'],
    ['news', 'title'],
  ];
  for (const [mapName, field] of dupCheckTypes) {
    const seen = new Map();
    for (const rec of store[mapName].values()) {
      const val = String(rec.data[field] ?? '').trim().toLowerCase();
      if (!val) continue;
      if (seen.has(val)) {
        addWarning(rec.file, findLine(rec.doc, rec.lineCounter, [field]), `duplicate ${field} "${rec.data[field]}" (also in ${seen.get(val)})`);
      } else {
        seen.set(val, rec.file);
      }
    }
  }

  // Issue form dropdown sync check (when .github/ISSUE_TEMPLATE/add-question.yml exists)
  if (checkIssueForm && fs.existsSync(issueFormPath)) {
    const formParsed = parseStrictYaml(issueFormPath);
    if (formParsed.errors.length === 0 && Array.isArray(formParsed.data?.body)) {
      const expectedSegments = [...store.segments.values()]
        .map((r) => r.data.name)
        .sort((a, b) => a.localeCompare(b));
      const expectedTracks = [...store.tracks.values()]
        .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name))
        .map((r) => r.data.name);

      const segField = formParsed.data.body.find((b) => b.id === 'segment');
      const trkField = formParsed.data.body.find((b) => b.id === 'track');
      const dispForm = path.relative(ROOT, issueFormPath).split(path.sep).join('/');

      if (segField && JSON.stringify(segField.attributes?.options) !== JSON.stringify(expectedSegments)) {
        addError(dispForm, 1, 'segment dropdown options are out of date; run npm run sync:forms');
      }
      if (trkField && JSON.stringify(trkField.attributes?.options) !== JSON.stringify(expectedTracks)) {
        addError(dispForm, 1, 'track dropdown options are out of date; run npm run sync:forms');
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings, store };
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let contentDir = path.join(ROOT, 'content');
  let importedDir = path.join(ROOT, 'imported');
  let checkIssueForm = true;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--content' && args[i + 1]) {
      contentDir = path.resolve(args[++i]);
      checkIssueForm = false;
    } else if (args[i] === '--imported' && args[i + 1]) {
      importedDir = path.resolve(args[++i]);
    }
  }

  const res = validateRepository({ contentDir, importedDir, checkIssueForm });
  for (const w of res.warnings) {
    console.warn(`WARN  ${w.file}:${w.line} - ${w.message}`);
  }
  for (const e of res.errors) {
    console.error(`ERROR ${e.file}:${e.line} - ${e.message}`);
  }
  console.log(
    `Validation ${res.ok ? 'passed' : 'failed'}: ${res.errors.length} error(s), ${res.warnings.length} warning(s).`,
  );
  if (!res.ok) process.exit(1);
}
