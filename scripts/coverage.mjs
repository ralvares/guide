import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRepository } from './validate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function resolveSeedCapabilities(seed, store) {
  if (!seed) return [...store.capabilities.keys()].sort();
  if (store.capabilities.has(seed)) return [seed];
  if (store.questions.has(seed)) return store.questions.get(seed).data.capabilities;
  if (store.tracks.has(seed)) {
    const caps = new Set();
    for (const q of store.questions.values()) {
      if (q.track === seed) for (const c of q.data.capabilities) caps.add(c);
    }
    return [...caps].sort();
  }
  if (store.features.has(seed)) {
    return [...store.capabilities.values()].filter((c) => c.data.features.includes(seed)).map((c) => c.id);
  }
  if (store.controls.has(seed)) {
    const hub = store.controls.get(seed).entry.hub;
    return [...store.capabilities.values()]
      .filter((c) => (c.data.hubs ?? []).some((h) => h.hub === hub))
      .map((c) => c.id);
  }
  if (store.news.has(seed)) {
    const n = store.news.get(seed).data;
    const caps = new Set(n.answer_with.capabilities ?? []);
    for (const qid of n.answer_with.questions ?? []) {
      for (const c of store.questions.get(qid)?.data.capabilities ?? []) caps.add(c);
    }
    return [...caps].sort();
  }
  // Check docs_ref match on features
  const featIds = [...store.features.values()].filter((f) => f.data.docs_ref === seed).map((f) => f.id);
  if (featIds.length > 0) {
    return [...store.capabilities.values()]
      .filter((c) => c.data.features.some((f) => featIds.includes(f)))
      .map((c) => c.id);
  }
  return [];
}

function main() {
  const args = process.argv.slice(2);
  let seed = '';
  let asJson = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--seed' && args[i + 1]) seed = args[++i];
    else if (args[i] === '--json') asJson = true;
  }

  const { store } = validateRepository({ checkIssueForm: false });
  const capIds = resolveSeedCapabilities(seed, store);
  if (capIds.length === 0) {
    console.error(`Seed "${seed}" did not resolve to any capability.`);
    process.exit(1);
  }

  const allIntents = store.vocab.intents.map((i) => i.key);
  const allFrameworks = [...store.frameworks.keys()].sort();
  const allRegulations = [...store.regulations.values()].sort((a, b) => a.id.localeCompare(b.id));

  const report = [];

  for (const cid of capIds) {
    const cap = store.capabilities.get(cid);
    const notApp = new Set((cap.data.not_applicable ?? []).map((x) => x.to));
    const capHubs = new Set((cap.data.hubs ?? []).map((h) => h.hub));
    const capQs = [...store.questions.values()].filter((q) => q.data.capabilities.includes(cid));
    const capDemos = [...store.demos.values()].filter((d) => d.data.capabilities.includes(cid));
    const hasWalkthrough = capDemos.length > 0;
    const hasDemo = capDemos.some((d) => Boolean(d.data.rehearsed && d.data.minutes));

    // 1. Question intents
    const coveredIntents = new Set(capQs.map((q) => q.data.intent));
    const missingIntents = allIntents.filter((i) => !coveredIntents.has(i) && !notApp.has(i));

    // 2. Audience framing
    const hasExecManager = Boolean(cap.data.outcomes);
    const missingAudienceGroups = [];
    if (!hasExecManager) missingAudienceGroups.push('executive/manager (missing capability outcomes)');
    if (!hasWalkthrough && !cap.data.not_demonstrable) missingAudienceGroups.push('practitioner (missing walkthrough)');

    // 3. Stages & Sources
    const featuresMissingSource = [];
    for (const fid of cap.data.features) {
      const f = store.features.get(fid);
      if (!f || (!f.data.docs_ref && !f.data.docs)) featuresMissingSource.push(fid);
    }

    // 4. Frameworks
    const coveredFws = new Set();
    for (const ctrl of store.controls.values()) {
      if (capHubs.has(ctrl.entry.hub)) coveredFws.add(ctrl.framework);
    }
    const missingFrameworks = allFrameworks.filter((fw) => !coveredFws.has(fw) && !notApp.has(fw));

    // 5. Regulations
    const missingRegulations = [];
    const expectedSegs = new Set();
    for (const reg of allRegulations) {
      const sharesHub = reg.data.hubs.some((h) => capHubs.has(h));
      if (sharesHub) {
        for (const s of reg.data.segments) expectedSegs.add(s);
      } else if (!notApp.has(reg.id)) {
        missingRegulations.push(reg.id);
      }
    }

    // 6. Segments
    const notedSegs = new Set();
    for (const q of capQs) {
      for (const s of Object.keys(q.data.segment_notes ?? {})) notedSegs.add(s);
      const t = store.tracks.get(q.track);
      for (const s of Object.keys(t?.data.segment_notes ?? {})) notedSegs.add(s);
    }
    const missingSegmentNotes = [...expectedSegs].filter((s) => !notedSegs.has(s));

    // 7. Proof
    const proofGaps = [];
    if (!hasWalkthrough && !cap.data.not_demonstrable) proofGaps.push('walkthrough');
    if (!hasDemo && !cap.data.not_demonstrable) proofGaps.push('rehearsed demo (or not_demonstrable)');

    report.push({
      capability: cid,
      name: cap.data.name,
      gaps: {
        question_intents: missingIntents,
        audience_framing: missingAudienceGroups,
        frameworks: missingFrameworks,
        regulations: missingRegulations,
        segments: missingSegmentNotes,
        proof: proofGaps,
        sources: featuresMissingSource,
      },
    });
  }

  if (asJson) {
    console.log(JSON.stringify({ seed: seed || 'all', capabilities: report }, null, 2));
    return;
  }

  console.log(`# Coverage report${seed ? ` for seed: ${seed}` : ''}\n`);
  for (const row of report) {
    console.log(`## ${row.name} (\`${row.capability}\`)\n`);
    console.log('| Dimension | Status | Missing |');
    console.log('| --- | --- | --- |');
    for (const [dim, missing] of Object.entries(row.gaps)) {
      const status = missing.length === 0 ? 'covered' : 'missing';
      console.log(`| ${dim} | ${status} | ${missing.length > 0 ? missing.join(', ') : '—'} |`);
    }
    console.log('');
  }
}

main();
