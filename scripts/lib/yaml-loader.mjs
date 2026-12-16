import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import YAML, { LineCounter, isAlias, isMap, isPair, isScalar, isSeq } from 'yaml';

/**
 * Parse a YAML file with the fixed specification settings (build-spec section 1a):
 * - YAML 1.2 core schema
 * - uniqueKeys enforced
 * - no anchors, aliases, merge keys (<<), custom tags, or multi-document files
 */
export function parseStrictYaml(filePath, rawText = null) {
  const text = rawText ?? fs.readFileSync(filePath, 'utf8');
  const lineCounter = new LineCounter();
  const docs = YAML.parseAllDocuments(text, {
    schema: 'core',
    uniqueKeys: true,
    lineCounter,
    strict: true,
  });

  const errors = [];
  if (docs.length === 0) {
    errors.push({ line: 1, message: 'file is empty' });
    return { data: null, doc: null, lineCounter, errors };
  }
  if (docs.length > 1) {
    errors.push({ line: 1, message: 'multi-document YAML files (---) are not allowed' });
  }

  const doc = docs[0];
  for (const err of doc.errors) {
    const pos = err.pos ? lineCounter.linePos(err.pos[0]) : { line: 1 };
    errors.push({ line: pos.line, message: err.message.split('\n')[0] });
  }

  // Walk AST to forbid anchors, aliases, merge keys (<<), and explicit tags (!)
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.anchor) {
      const pos = node.range ? lineCounter.linePos(node.range[0]) : { line: 1 };
      errors.push({ line: pos.line, message: `YAML anchors (&${node.anchor}) are not allowed` });
    }
    if (isAlias(node)) {
      const pos = node.range ? lineCounter.linePos(node.range[0]) : { line: 1 };
      errors.push({ line: pos.line, message: 'YAML aliases (*) are not allowed' });
      return;
    }
    if (node.tag) {
      const pos = node.range ? lineCounter.linePos(node.range[0]) : { line: 1 };
      errors.push({ line: pos.line, message: `YAML tags (${node.tag}) are not allowed` });
    }
    if (isMap(node)) {
      for (const item of node.items) {
        if (isPair(item)) {
          if (isScalar(item.key) && item.key.value === '<<') {
            const pos = item.key.range ? lineCounter.linePos(item.key.range[0]) : { line: 1 };
            errors.push({ line: pos.line, message: 'YAML merge keys (<<) are not allowed' });
          }
          visit(item.key);
          visit(item.value);
        }
      }
    } else if (isSeq(node)) {
      for (const item of node.items) visit(item);
    }
  }

  visit(doc.contents);

  if (errors.length > 0) {
    return { data: null, doc, lineCounter, errors };
  }

  const data = doc.toJS({ maxAliasCount: 0 });
  return { data, doc, lineCounter, errors: [] };
}

/**
 * Find 1-based line number in a YAML document for a JSON pointer / key path.
 */
export function findLine(doc, lineCounter, pathSegments) {
  if (!doc || !doc.contents || !lineCounter) return 1;
  let current = doc.contents;
  let lastRange = current.range;
  for (const seg of pathSegments) {
    if (isMap(current)) {
      const pair = current.items.find(
        (p) => isPair(p) && isScalar(p.key) && String(p.key.value) === String(seg),
      );
      if (!pair) break;
      lastRange = pair.key?.range ?? pair.value?.range ?? lastRange;
      current = pair.value;
    } else if (isSeq(current)) {
      const idx = Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= current.items.length) break;
      const item = current.items[idx];
      lastRange = item?.range ?? lastRange;
      current = item;
    } else {
      break;
    }
  }
  return lastRange ? lineCounter.linePos(lastRange[0]).line : 1;
}

/**
 * Parse and verify imported file header + sha256 checksum (yaml-reference section 17).
 */
export function verifyImportedHeader(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const requiredKeys = ['source', 'source_version', 'imported', 'license', 'checksum'];
  const header = {};
  let headerLines = 0;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^#\s*(source|source_version|imported|license|checksum):\s*(.*)$/);
    if (m) {
      header[m[1]] = m[2].trim();
      headerLines = i + 1;
    } else {
      break;
    }
  }

  const missing = requiredKeys.filter((k) => !header[k]);
  if (missing.length > 0) {
    return {
      ok: false,
      line: 1,
      message: `missing required imported header field(s): ${missing.join(', ')}`,
      header,
    };
  }

  const body = lines.slice(headerLines).join('\n');
  const expectedMatch = header.checksum.match(/^sha256:([a-f0-9]{64})$/);
  if (!expectedMatch) {
    return {
      ok: false,
      line: headerLines,
      message: `invalid checksum format "${header.checksum}"; expected sha256:<64 hex chars>`,
      header,
    };
  }

  const actual = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
  if (actual !== expectedMatch[1]) {
    return {
      ok: false,
      line: headerLines,
      message: `checksum mismatch (expected ${expectedMatch[1].slice(0, 12)}..., got ${actual.slice(0, 12)}...). Re-run the import script instead of editing by hand.`,
      header,
    };
  }

  return { ok: true, header, body };
}

/**
 * Simple Levenshtein distance for "Did you mean ...?" hints.
 */
export function didYouMean(target, candidates) {
  if (!target || !candidates || candidates.length === 0) return null;
  let best = null;
  let bestDist = Infinity;
  const a = String(target).toLowerCase();
  for (const cand of candidates) {
    const b = String(cand).toLowerCase();
    const m = a.length;
    const n = b.length;
    if (Math.abs(m - n) > 4) continue;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    if (dp[m][n] < bestDist) {
      bestDist = dp[m][n];
      best = cand;
    }
  }
  const threshold = Math.max(2, Math.floor(a.length * 0.35));
  return bestDist <= threshold ? best : null;
}

export function walkYamlFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  function walk(curr) {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml'))) {
        results.push(full);
      }
    }
  }
  walk(dir);
  return results.sort();
}
