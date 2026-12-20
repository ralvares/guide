import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildData } from './build-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EXPORT_DIR = path.join(ROOT, 'exports');

function isEvalHoldout(questionId) {
  const hex = crypto.createHash('sha256').update(questionId).digest('hex').slice(0, 8);
  return parseInt(hex, 16) % 10 === 0;
}

function writeJsonl(filePath, records) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, records.map((r) => JSON.stringify(r)).join('\n') + (records.length ? '\n' : ''), 'utf8');
}

function main() {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-export-'));
  try {
    buildData({ outDir: tmpData, checkIssueForm: false, quiet: true });
    const graph = JSON.parse(fs.readFileSync(path.join(tmpData, 'graph.json'), 'utf8'));
    const commit = graph.meta.commit;

    const qaReviewed = [];
    const qaDrafts = [];
    const evalRecords = [];
    const chunks = [];
    const walkthroughs = [];

    // Questions × Audiences
    for (const qid of Object.keys(graph.questions)) {
      const [trackId] = qid.split('/');
      const trackData = JSON.parse(fs.readFileSync(path.join(tmpData, 'tracks', `${trackId}.json`), 'utf8'));
      const fullQ = trackData.questions.find((item) => item.id === qid);
      if (!fullQ) continue;
      const sources = [...new Set(fullQ.features.map((f) => f.docs_url).filter(Boolean))];
      const nonGaNotes = fullQ.features
        .filter((f) => f.maturity && f.maturity !== 'ga')
        .map((f) => `${f.product_name} — ${f.name} (${f.maturity}${f.support ? `: ${f.support}` : ''})`);
      const maturitySuffix = nonGaNotes.length > 0 ? `\n\nMaturity & support notes: ${nonGaNotes.join(' ')}` : '';

      for (const [audId, aud] of Object.entries(graph.audiences)) {
        let framedAnswer = fullQ.answer;
        if (fullQ.audiences?.[audId]) {
          framedAnswer = fullQ.audiences[audId];
        } else if (aud.group === 'executive' || aud.group === 'manager') {
          const outs = fullQ.capability_details
            .filter((c) => c.outcomes)
            .map((c) => `${c.name}: ${c.outcomes.risk} ${c.outcomes.metric} ${c.outcomes.effort} ${c.outcomes.money}`);
          if (outs.length > 0) framedAnswer = outs.join(' ');
        }

        const rec = {
          id: `${qid}::${audId}`,
          question: fullQ.text,
          variants: fullQ.variants ?? [],
          answer: `${framedAnswer}${maturitySuffix}`,
          audience: audId,
          segments: fullQ.segments ?? [],
          ...(fullQ.segment_notes && Object.keys(fullQ.segment_notes).length > 0
            ? { segment_notes: fullQ.segment_notes }
            : {}),
          ...(nonGaNotes.length > 0 ? { non_ga_notes: nonGaNotes } : {}),
          difficulty: fullQ.difficulty ?? 'basic',
          track: fullQ.track,
          capabilities: fullQ.capabilities,
          features: fullQ.features.map((f) => f.id),
          controls: fullQ.controls.map((c) => c.id),
          sources,
          status: fullQ.status,
          reviewed: fullQ.reviewed ?? null,
          provenance: { file: fullQ.file, commit, owner: fullQ.owner },
        };

        if (fullQ.status === 'reviewed') {
          if (isEvalHoldout(qid)) evalRecords.push(rec);
          else qaReviewed.push(rec);
        } else {
          qaDrafts.push(rec);
        }
      }

      if (fullQ.status === 'reviewed') {
        chunks.push({
          id: `question:${qid}`,
          type: 'question',
          title: fullQ.text,
          text: `${fullQ.answer}${maturitySuffix}`,
          route: `/track/${fullQ.track}?q=${fullQ.slug}`,
          ...(fullQ.segment_notes && Object.keys(fullQ.segment_notes).length > 0
            ? { segment_notes: fullQ.segment_notes }
            : {}),
          ...(nonGaNotes.length > 0 ? { non_ga_notes: nonGaNotes } : {}),
          sources,
          status: fullQ.status,
          provenance: { file: fullQ.file, commit, owner: fullQ.owner },
        });
      }
    }

    // Capabilities & Demos (only status: reviewed enter training exports)
    for (const [cid, cap] of Object.entries(graph.capabilities)) {
      if (cap.status !== 'reviewed') continue;
      const capFeats = (cap.features ?? []).map((fid) => graph.features[fid]).filter(Boolean);
      const capSources = [...new Set(capFeats.map((f) => f.docs_url).filter(Boolean))];
      const capNonGa = capFeats
        .filter((f) => f.maturity && f.maturity !== 'ga')
        .map((f) => `${f.product_name ?? f.product} — ${f.name} (${f.maturity}${f.support ? `: ${f.support}` : ''})`);
      const capMaturitySuffix = capNonGa.length > 0 ? `\n\nMaturity & support notes: ${capNonGa.join(' ')}` : '';
      chunks.push({
        id: `capability:${cid}`,
        type: 'capability',
        title: cap.name,
        text: `${cap.concept}${capMaturitySuffix}`,
        route: `/capability/${cid}`,
        ...(capNonGa.length > 0 ? { non_ga_notes: capNonGa } : {}),
        sources: capSources,
        status: cap.status,
        provenance: { file: cap.file, commit, owner: cap.owner },
      });
    }

    for (const [did, demo] of Object.entries(graph.demos)) {
      if (demo.status !== 'reviewed') continue;
      walkthroughs.push({
        id: did,
        title: demo.title,
        capabilities: demo.capabilities,
        audiences: demo.audiences,
        steps: demo.steps,
        proof: demo.proof,
        status: demo.status,
        provenance: { file: demo.file, commit, owner: demo.owner },
      });
    }

    fs.rmSync(EXPORT_DIR, { recursive: true, force: true });
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
    writeJsonl(path.join(EXPORT_DIR, 'qa.jsonl'), qaReviewed);
    writeJsonl(path.join(EXPORT_DIR, 'drafts.jsonl'), qaDrafts);
    writeJsonl(path.join(EXPORT_DIR, 'eval.jsonl'), evalRecords);
    writeJsonl(path.join(EXPORT_DIR, 'chunks.jsonl'), chunks);
    writeJsonl(path.join(EXPORT_DIR, 'walkthroughs.jsonl'), walkthroughs);

    console.log(
      `Exported datasets to exports/: qa=${qaReviewed.length}, eval=${evalRecords.length}, drafts=${qaDrafts.length}, chunks=${chunks.length}, walkthroughs=${walkthroughs.length}.`,
    );
  } finally {
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
}

main();
