import crypto from 'node:crypto';
import path from 'node:path';

export const DOCS_CACHE_DIR = '.docs-cache';
export const MANIFEST_REL_PATH = 'docs/upstream-sources.yaml';
export const LOCKFILE_REL_PATH = 'docs/upstream-sources.lock.yaml';

export function sanitizeSegment(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveCacheRelPath(category, id, version, guide) {
  return path.posix.join(
    DOCS_CACHE_DIR,
    sanitizeSegment(category),
    sanitizeSegment(id),
    sanitizeSegment(version),
    `${sanitizeSegment(guide)}.md`,
  );
}

export function sha256Hex(bufOrString) {
  return crypto.createHash('sha256').update(bufOrString).digest('hex');
}

export function isValidPdfBuffer(buf) {
  if (!buf || buf.length < 16) return false;
  return buf.subarray(0, 5).toString('utf8') === '%PDF-';
}

export function normalizePdfText(rawText) {
  let text = String(rawText || '');
  // Normalize common PDF ligatures & line endings
  text = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .replace(/\u00A0/g, ' ');

  const rawPages = text.split('\f');
  const pagesOut = [];
  for (let i = 0; i < rawPages.length; i++) {
    const lines = rawPages[i]
      .split('\n')
      .map((l) => l.replace(/[ \t]+$/g, ''))
      .filter((l) => {
        const trimmed = l.trim();
        // Drop standalone page numbers
        if (/^\d{1,4}$/.test(trimmed)) return false;
        return true;
      });
    const body = lines
      .join('\n')
      .replace(/\.{6,}[ \t]*\d+$/gm, '') // strip dot-leaders in PDF TOCs (same line only)
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!body) continue;
    pagesOut.push(`<!-- page ${i + 1} -->\n\n${body}`);
  }
  return pagesOut.join('\n\n---\n\n').trim();
}

export function formatCachedMarkdown(meta, bodyText) {
  const fmLines = [
    '---',
    `category: ${JSON.stringify(meta.category)}`,
    `id: ${JSON.stringify(meta.id)}`,
    `version: ${JSON.stringify(String(meta.version))}`,
    `guide: ${JSON.stringify(meta.guide)}`,
    `format: ${JSON.stringify(meta.format)}`,
    `source_url: ${JSON.stringify(meta.source_url)}`,
    `sha256: ${JSON.stringify(meta.sha256)}`,
    ...(meta.pages != null ? [`pages: ${meta.pages}`] : []),
    `fetched_at: ${JSON.stringify(meta.fetched_at)}`,
    '---',
    '',
    `# ${meta.title || `${meta.id} ${meta.version} — ${meta.guide}`}`,
    '',
  ];
  return `${fmLines.join('\n')}${String(bodyText || '').trim()}\n`;
}

export function parseFrontmatter(mdText) {
  const m = String(mdText || '').match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z0-9_]+):\s*(.+)$/);
    if (!kv) continue;
    try {
      out[kv[1]] = JSON.parse(kv[2]);
    } catch {
      out[kv[1]] = kv[2].trim();
    }
  }
  return out;
}

export function validateUpstreamManifest(manifest, portfolioProductIds = []) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return ['Manifest must be a YAML object with portfolio and compliance sections.'];
  }
  const portfolio = Array.isArray(manifest.portfolio) ? manifest.portfolio : [];
  const compliance = Array.isArray(manifest.compliance) ? manifest.compliance : [];

  const byId = new Map();
  for (const entry of portfolio) {
    if (!entry?.id) {
      errors.push('Portfolio entry missing id.');
      continue;
    }
    if (byId.has(entry.id)) {
      errors.push(`Duplicate portfolio id in upstream-sources.yaml: ${entry.id}`);
    }
    byId.set(entry.id, entry);
  }

  for (const pid of portfolioProductIds) {
    if (!byId.has(pid)) {
      errors.push(`Portfolio product "${pid}" is missing from ${MANIFEST_REL_PATH}.`);
    }
  }

  for (const [id, entry] of byId.entries()) {
    if (entry.inherits_from) {
      if (!byId.has(entry.inherits_from)) {
        errors.push(`Portfolio "${id}" inherits_from unknown product "${entry.inherits_from}".`);
      }
      continue;
    }
    if (!Array.isArray(entry.guides) || entry.guides.length === 0) {
      errors.push(`Portfolio "${id}" must define guides[] or inherits_from.`);
      continue;
    }
    for (const g of entry.guides) {
      if (!g.guide || !g.version || !g.url || !g.format) {
        errors.push(`Portfolio "${id}" guide missing required field (guide/version/url/format).`);
      }
      if (g.format && !['pdf', 'cloudfront_html'].includes(g.format)) {
        errors.push(`Portfolio "${id}" guide "${g.guide}" has unsupported format "${g.format}".`);
      }
      if (g.url && !/^https:\/\//.test(g.url)) {
        errors.push(`Portfolio "${id}" guide "${g.guide}" URL must use https://.`);
      }
    }
  }

  const compIds = new Set();
  for (const entry of compliance) {
    if (!entry?.id) {
      errors.push('Compliance entry missing id.');
      continue;
    }
    if (compIds.has(entry.id)) {
      errors.push(`Duplicate compliance id in upstream-sources.yaml: ${entry.id}`);
    }
    compIds.add(entry.id);
    if (entry.access === 'restricted') {
      if (!entry.reason) errors.push(`Restricted compliance entry "${entry.id}" must explain reason.`);
      continue;
    }
    if (!Array.isArray(entry.guides) || entry.guides.length === 0) {
      errors.push(`Compliance "${entry.id}" must define guides[] or access: restricted.`);
      continue;
    }
    for (const g of entry.guides) {
      if (!g.guide || !g.version || !g.url || !g.format) {
        errors.push(`Compliance "${entry.id}" guide missing required field (guide/version/url/format).`);
      }
      if (g.format && !['pdf', 'cloudfront_html', 'stig_zip'].includes(g.format)) {
        errors.push(`Compliance "${entry.id}" guide "${g.guide}" has unsupported format "${g.format}".`);
      }
      if (g.url && !/^https:\/\//.test(g.url)) {
        errors.push(`Compliance "${entry.id}" guide "${g.guide}" URL must use https://.`);
      }
    }
  }

  return errors;
}
