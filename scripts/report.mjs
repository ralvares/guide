import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRepository } from './validate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function main() {
  const now = new Date();
  const res = validateRepository({ checkIssueForm: false, now });
  const { store } = res;

  const lines = [
    '# Security Prep Kit — Content Report',
    '',
    `Generated: ${now.toISOString().slice(0, 10)}`,
    '',
    '## Track completeness',
    '',
    '| Track | Status | Questions | Rehearsed demos |',
    '| --- | --- | --- | --- |',
  ];

  const tracks = [...store.tracks.values()].sort((a, b) => a.data.order - b.data.order);
  for (const t of tracks) {
    const qs = [...store.questions.values()].filter((q) => q.track === t.id);
    const capSet = new Set(qs.flatMap((q) => q.data.capabilities));
    const rehearsed = [...store.demos.values()].filter(
      (d) => d.data.rehearsed && d.data.capabilities.some((c) => capSet.has(c)),
    ).length;
    lines.push(`| ${t.data.name} | ${t.data.status} | ${qs.length} | ${rehearsed} |`);
  }

  // Draft & Stale nodes
  const drafts = [];
  const stale = [];
  const maps = [
    store.segments,
    store.audiences,
    store.products,
    store.features,
    store.hubs,
    store.frameworks,
    store.regulations,
    store.capabilities,
    store.gaps,
    store.demos,
    store.tracks,
    store.questions,
    store.topics,
    store.terms,
    store.resources,
    store.cves,
    store.news,
  ];
  for (const m of maps) {
    for (const rec of m.values()) {
      if (rec.data.status === 'draft') drafts.push(rec.file);
      if (rec.data.status === 'reviewed' && rec.data.reviewed) {
        const diff = (now.getTime() - new Date(`${rec.data.reviewed}T00:00:00Z`).getTime()) / (1000 * 60 * 60 * 24);
        if (diff > 183) stale.push(`${rec.file} (reviewed ${rec.data.reviewed})`);
      }
    }
  }

  lines.push('', `## Draft nodes (${drafts.length})`, '');
  for (const f of drafts.slice(0, 30)) lines.push(`- ${f}`);
  if (drafts.length > 30) lines.push(`- ... and ${drafts.length - 30} more`);

  lines.push('', `## Stale nodes (> 6 months, ${stale.length})`, '');
  if (stale.length === 0) lines.push('None.');
  else for (const s of stale) lines.push(`- ${s}`);

  // Manual rules without resolution
  const resolved = new Set(store.manual_rules.map((m) => m.entry.rule));
  const unresolvedManual = [...store.co_rules.values()].filter((r) => r.manual && !resolved.has(r.name));
  lines.push('', `## Manual Compliance Operator rules needing resolution (${unresolvedManual.length})`, '');
  if (unresolvedManual.length === 0) lines.push('None.');
  else for (const r of unresolvedManual) lines.push(`- \`${r.name}\`: ${r.title}`);

  // Validation warnings
  lines.push('', `## Validation warnings (${res.warnings.length})`, '');
  if (res.warnings.length === 0) lines.push('None.');
  else for (const w of res.warnings) lines.push(`- ${w.file}:${w.line} — ${w.message}`);

  const markdown = lines.join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'report.md'), markdown, 'utf8');
  console.log(`Wrote report.md (${drafts.length} drafts, ${stale.length} stale, ${res.warnings.length} warnings).`);
}

main();
