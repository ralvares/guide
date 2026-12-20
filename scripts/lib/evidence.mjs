import fs from 'node:fs';
import path from 'node:path';
import { DOCS_CACHE_DIR } from './docs-cache.mjs';

export const EVIDENCE_MAP_REL_PATH = 'docs/evidence-map.yaml';
export const MIN_QUOTE_LENGTH = 35;
export const MIN_CLAIM_LENGTH = 15;

export function isLowQualityQuote(quote) {
  const s = String(quote || '').trim();
  if (s.length < MIN_QUOTE_LENGTH) return `quote too short (< ${MIN_QUOTE_LENGTH} chars)`;
  if (/\bContents\s+1\b|\.\.\.\.\.\./i.test(s)) return 'quote appears to be a PDF Table of Contents snippet rather than body prose';
  if (/<!--\s*page\b/i.test(s)) return 'quote must not contain a page marker';
  if (/^#\s+/.test(s)) return 'quote must be body prose, not a generated Markdown document title';
  if (/<\/?(?:div|span|p|a|ul|ol|li|table|tr|td|th|section|header|footer|h[1-6]|br|hr|img|code|pre|strong|em)\b[^>]*>/i.test(s)) {
    return 'quote must be clean text, not raw HTML markup';
  }
  if (/^[a-z]/.test(s) && !/^(?:oc|apiVersion|kind|spec|metadata|openshift|kubectl|roxctl|pip|tufcli|cosign|crun|runC|etcd|kserve|vllm|podman|skopeo|default)\b/.test(s)) {
    return 'quote starts mid-word or mid-sentence (must start cleanly on a sentence/clause boundary)';
  }
  return null;
}

export function normalizeForQuoteMatch(text, { keepWrapHyphen = false } = {}) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u00AD\u200B]/g, '') // soft hyphen / zero-width space
    .replace(/-\n(?=[a-z])/g, keepWrapHyphen ? '-' : '') // unwrap PDF hyphenated line wraps
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function quoteExistsInDoc(docText, quote) {
  const normQuote = normalizeForQuoteMatch(quote);
  if (normQuote.length < MIN_QUOTE_LENGTH) return false;
  return (
    normalizeForQuoteMatch(docText, { keepWrapHyphen: false }).includes(normQuote) ||
    normalizeForQuoteMatch(docText, { keepWrapHyphen: true }).includes(normQuote)
  );
}

/**
 * Extract the text slice for a given PDF page marker `<!-- page N -->` (including page N+1
 * to allow quotes that wrap across a page boundary). Returns null if the document has no page markers.
 */
export function extractPageWindow(docText, pageNum) {
  const markerRe = /<!--\s*page\s+(\d+)\s*-->/g;
  const markers = [];
  let m;
  while ((m = markerRe.exec(docText)) !== null) {
    markers.push({ page: Number(m[1]), index: m.index });
  }
  if (markers.length === 0) return null;
  const idx = markers.findIndex((x) => x.page === pageNum);
  if (idx === -1) return '';
  const start = markers[idx].index;
  const end = idx + 2 < markers.length ? markers[idx + 2].index : docText.length;
  return docText.slice(start, end);
}

export function verifyEvidenceMap({
  rootDir,
  evidenceMap,
  requiredFeatureIds = [],
  requiredReleaseKeys = [],
  requiredComplianceIds = [],
  structuralOnly = false,
  requireClaims = false,
}) {
  const errors = [];
  let checkedQuotes = 0;
  let checkedClaims = 0;
  const docCache = new Map();

  const loadDoc = (relDoc) => {
    if (docCache.has(relDoc)) return docCache.get(relDoc);
    const cleanRel = relDoc.replace(/^\.docs-cache\//, '');
    const abs = path.join(rootDir, DOCS_CACHE_DIR, cleanRel);
    if (!fs.existsSync(abs)) {
      docCache.set(relDoc, null);
      return null;
    }
    const content = fs.readFileSync(abs, 'utf8');
    // Strip YAML frontmatter so quotes must match actual upstream body text, not metadata
    const body = content.replace(/^---\n[\s\S]*?\n---\n/, '');
    const normNoHyphen = normalizeForQuoteMatch(body, { keepWrapHyphen: false });
    const normKeepHyphen = normalizeForQuoteMatch(body, { keepWrapHyphen: true });
    const hasPages = /<!--\s*page\s+\d+\s*-->/.test(body);
    const entry = { body, normNoHyphen, normKeepHyphen, hasPages };
    docCache.set(relDoc, entry);
    return entry;
  };

  if (!evidenceMap || typeof evidenceMap !== 'object') {
    return { errors: [`${EVIDENCE_MAP_REL_PATH} must be a YAML object.`], checkedQuotes: 0, checkedClaims: 0 };
  }

  const features = evidenceMap.features || {};
  const releases = evidenceMap.releases || {};
  const compliance = evidenceMap.compliance || {};

  const checkEntryList = (section, key, entries) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      errors.push(`${section}.${key}: must have at least one evidence entry.`);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e || typeof e !== 'object') {
        errors.push(`${section}.${key}[${i}]: entry must be an object.`);
        continue;
      }
      if (e.verified_via === 'external-archive') {
        if (!e.url || !e.note) {
          errors.push(`${section}.${key}[${i}]: external-archive entry requires url and note.`);
        }
        continue;
      }
      if (requireClaims || e.claim !== undefined) {
        const claimStr = String(e.claim || '').trim();
        if (claimStr.length < MIN_CLAIM_LENGTH) {
          errors.push(`${section}.${key}[${i}]: missing or too-short atomic claim (>= ${MIN_CLAIM_LENGTH} chars required).`);
          continue;
        }
        if (/\bNOT_IN_CACHED_DOCS\b|\.docs-cache\b/i.test(claimStr)) {
          errors.push(`${section}.${key}[${i}]: claim leaks internal audit sentinel or cache path ("NOT_IN_CACHED_DOCS" / ".docs-cache").`);
          continue;
        }
        checkedClaims++;
      }
      if (!e.doc || !e.quote) {
        errors.push(`${section}.${key}[${i}]: missing required doc or quote.`);
        continue;
      }
      const qualityErr = isLowQualityQuote(e.quote);
      if (qualityErr) {
        errors.push(`${section}.${key}[${i}]: ${qualityErr}: "${String(e.quote).slice(0, 80)}"`);
        continue;
      }
      if (e.page !== undefined && (!Number.isInteger(e.page) || e.page < 1)) {
        errors.push(`${section}.${key}[${i}]: page must be a positive integer (got ${JSON.stringify(e.page)}).`);
        continue;
      }
      if (structuralOnly) {
        checkedQuotes++;
        continue;
      }
      const docObj = loadDoc(e.doc);
      if (docObj === null) {
        errors.push(`${section}.${key}[${i}]: cached doc not found: ${DOCS_CACHE_DIR}/${e.doc}`);
        continue;
      }
      checkedQuotes++;
      const normQuote = normalizeForQuoteMatch(e.quote);
      const matched = docObj.normNoHyphen.includes(normQuote) || docObj.normKeepHyphen.includes(normQuote);
      if (!matched) {
        errors.push(
          `${section}.${key}[${i}]: verbatim quote NOT FOUND in ${DOCS_CACHE_DIR}/${e.doc} -> "${String(e.quote).slice(0, 120)}"`,
        );
        continue;
      }
      if (docObj.hasPages) {
        if (e.page === undefined) {
          errors.push(
            `${section}.${key}[${i}]: missing required integer "page" field for paginated PDF doc ${DOCS_CACHE_DIR}/${e.doc}`,
          );
        } else {
          const pageSlice = extractPageWindow(docObj.body, e.page);
          if (!pageSlice || !quoteExistsInDoc(pageSlice, e.quote)) {
            errors.push(
              `${section}.${key}[${i}]: quote exists in ${DOCS_CACHE_DIR}/${e.doc} but NOT on page ${e.page} -> "${String(e.quote).slice(0, 90)}"`,
            );
          }
        }
      }
    }
  };

  for (const fid of requiredFeatureIds) {
    if (!features[fid]) {
      errors.push(`Missing evidence-map entry for portfolio feature "${fid}".`);
    } else {
      checkEntryList('features', fid, features[fid]);
    }
  }
  for (const fid of Object.keys(features)) {
    if (!requiredFeatureIds.includes(fid)) {
      errors.push(`Orphan evidence-map entry for nonexistent portfolio feature "${fid}".`);
    }
  }

  for (const rkey of requiredReleaseKeys) {
    if (!releases[rkey]) {
      errors.push(`Missing evidence-map entry for release "${rkey}".`);
    } else {
      checkEntryList('releases', rkey, releases[rkey]);
    }
  }
  for (const rkey of Object.keys(releases)) {
    if (!requiredReleaseKeys.includes(rkey)) {
      errors.push(`Orphan evidence-map entry for nonexistent release "${rkey}".`);
    }
  }

  for (const cid of requiredComplianceIds) {
    if (!compliance[cid]) {
      errors.push(`Missing evidence-map entry for open cached compliance source "${cid}".`);
    } else {
      checkEntryList('compliance', cid, compliance[cid]);
    }
  }
  for (const cid of Object.keys(compliance)) {
    if (!requiredComplianceIds.includes(cid)) {
      errors.push(`Orphan evidence-map entry for unknown compliance source "${cid}".`);
    }
  }

  return { errors, checkedQuotes, checkedClaims };
}
