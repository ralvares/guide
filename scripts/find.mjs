import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRepository } from './validate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function main() {
  const query = process.argv.slice(2).join(' ').trim().toLowerCase();
  if (!query) {
    console.error('Usage: npm run find -- "<words>"');
    process.exit(1);
  }
  const terms = query.split(/\s+/).filter(Boolean);
  const { store } = validateRepository({ checkIssueForm: false });

  const hits = [];
  const check = (type, id, title, haystack, file) => {
    const norm = `${id} ${title} ${haystack}`.toLowerCase();
    const score = terms.reduce((acc, t) => acc + (norm.includes(t) ? 1 : 0), 0);
    if (score > 0) hits.push({ score, type, id, title, file });
  };

  for (const r of store.tracks.values()) check('track', r.id, r.data.name, `${r.data.quote} ${r.data.primer}`, r.file);
  for (const r of store.questions.values()) check('question', r.id, r.data.text, `${r.data.answer} ${(r.data.variants ?? []).join(' ')}`, r.file);
  for (const r of store.capabilities.values()) check('capability', r.id, r.data.name, r.data.concept, r.file);
  for (const r of store.features.values()) check('feature', r.id, r.data.name, `${r.data.summary} ${r.data.docs_ref ?? ''}`, r.file);
  for (const r of store.demos.values()) check('demo', r.id, r.data.title, r.data.proof, r.file);
  for (const r of store.products.values()) check('product', r.id, r.data.name, `${r.data.short} ${r.data.summary}`, r.file);
  for (const c of store.controls.values()) {
    const fw = store.frameworks.get(c.framework);
    check('control', c.id, `${fw?.data.name ?? c.framework} ${c.entry.key} ${c.entry.title}`, (fw?.data.aliases ?? []).join(' '), c.file);
  }
  for (const r of store.regulations.values()) check('regulation', r.id, r.data.name, (r.data.aliases ?? []).join(' '), r.file);
  for (const r of store.topics.values()) check('topic', r.id, r.data.name, r.data.summary, r.file);
  for (const r of store.terms.values()) check('term', r.id, r.data.term, `${(r.data.aliases ?? []).join(' ')} ${r.data.definition}`, r.file);
  for (const r of store.cves.values()) check('cve', r.id, r.data.name ?? r.id, `${r.data.summary} ${r.data.component}`, r.file);
  for (const r of store.news.values()) check('news', r.id, r.data.title, `${r.data.what_happened} ${(r.data.cves ?? []).join(' ')}`, r.file);
  for (const [id, topic] of store.docs.entries()) {
    check('docs_topic', id, topic.title, `${topic.headings.join(' ')} ${topic.summary}`, `imported/docs/ (${topic.url})`);
  }

  hits.sort((a, b) => b.score - a.score || a.type.localeCompare(b.type) || a.id.localeCompare(b.id));
  if (hits.length === 0) {
    console.log(`No matches found for "${query}".`);
    return;
  }
  for (const h of hits.slice(0, 30)) {
    console.log(`[${h.type}] ${h.id} — ${h.title} (${h.file})`);
  }
  console.log(`\nFound ${hits.length} match(es) for "${query}".`);
}

main();
