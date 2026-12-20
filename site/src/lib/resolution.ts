import type { BuiltCatalog, BuiltDemoPage, BuiltTrackPage } from '../types/generated';

type AudienceDef = BuiltCatalog['audiences'][number];
type QuestionJoined = BuiltTrackPage['questions'][number];
type RegulationRef = BuiltTrackPage['regulations'][number];
type LabRef = BuiltTrackPage['labs'][number];

export interface StackProductMeta {
  id: string;
  short: string;
  name: string;
  tier: string;
  docs?: string;
}

export function isAddonTier(tier?: string): boolean {
  return tier === 'add-on-product' || tier === 'partner-ecosystem';
}

export function computeExcludedProductSet(
  products: StackProductMeta[],
  stackMode: 'all' | 'included-only',
  explicitExcluded: string[],
): Set<string> {
  const activeIds = new Set(products.map((p) => p.id));
  const out = new Set<string>();
  if (stackMode === 'included-only') {
    for (const p of products) {
      if (isAddonTier(p.tier)) out.add(p.id);
    }
  }
  for (const id of explicitExcluded) {
    if (activeIds.has(id)) out.add(id);
  }
  return out;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripOptionalClauses(text: string): string {
  // Mask parenthetical optional/alternative clauses (allowing 1 nested paren pair like "(or optional ... (RHACS) ...)")
  let cleaned = text.replace(/\((?:optional|or)\b(?:[^()]|\([^()]*\))*\)/gi, ' ');
  // Mask non-parenthetical "optional ..." clauses up to clause separators (preserving decimal dots like 1.5 or 3.6)
  cleaned = cleaned.replace(/\boptional\b(?:(?![,;]|(?:\.(?:\s|$))).)+/gi, ' ');
  return cleaned;
}

function productMatchTokens(p: StackProductMeta): string[] {
  const baseName = p.name
    .replace(/\s+for\s+(?:Red Hat\s+)?(?:OpenShift|Kubernetes)\b.*$/i, '')
    .trim();
  const raw = [p.name, baseName, p.short].filter((t) => t && t.length >= 3);
  return [...new Set(raw)];
}

function mentionsProductInText(text: string, p: StackProductMeta): boolean {
  if (!text) return false;
  for (const tok of productMatchTokens(p)) {
    const re = new RegExp(`\\b${escapeRe(tok)}\\b`, 'i');
    if (re.test(text)) return true;
  }
  return false;
}

function mentionsRequiredExcludedProduct(
  text: string,
  excludedMeta: StackProductMeta[],
): boolean {
  if (!text || excludedMeta.length === 0) return false;
  const requiredText = stripOptionalClauses(text);
  for (const p of excludedMeta) {
    if (mentionsProductInText(requiredText, p)) return true;
  }
  return false;
}

function docsProductSlug(url?: string): string {
  const m = String(url ?? '').match(/\/en\/documentation\/([^/]+)(?:\/|$)/i);
  return m ? m[1].toLowerCase() : '';
}

export function isCapabilityAllowedForStack(
  capId: string,
  capProducts: Map<string, string[]>,
  excluded: Set<string>,
): boolean {
  if (excluded.size === 0) return true;
  const prodIds = capProducts.get(capId) ?? [];
  return prodIds.length === 0 || prodIds.some((pid) => !excluded.has(pid));
}

export function isDemoAllowedForStack(
  demo: { title: string; capabilities: string[]; environment?: { needs?: string } },
  capProducts: Map<string, string[]>,
  excluded: Set<string>,
  products: StackProductMeta[],
): boolean {
  if (excluded.size === 0) return true;
  const prodIds = [...new Set(demo.capabilities.flatMap((cid) => capProducts.get(cid) ?? []))];
  if (prodIds.length > 0 && prodIds.every((pid) => excluded.has(pid))) return false;
  const excludedMeta = products.filter((p) => excluded.has(p.id));
  const needs = demo.environment?.needs ?? '';
  if (mentionsRequiredExcludedProduct(needs, excludedMeta)) return false;
  // If an excluded product is explicitly listed in environment.needs ONLY inside an optional clause,
  // do not reject the demo due to a generic phrase match in demo.title.
  const titleExcludedMeta = excludedMeta.filter(
    (p) => !(mentionsProductInText(needs, p) && !mentionsRequiredExcludedProduct(needs, [p])),
  );
  if (mentionsRequiredExcludedProduct(demo.title, titleExcludedMeta)) return false;
  return true;
}

export function isLabAllowedForStack(
  lab: { key: string; title: string; url?: string; summary?: string },
  labProducts: Map<string, string[]>,
  excluded: Set<string>,
  products: StackProductMeta[],
): boolean {
  if (excluded.size === 0) return true;
  const excludedMeta = products.filter((p) => excluded.has(p.id));
  const summary = lab.summary ?? '';
  const prodIds = labProducts.get(lab.key) ?? [];
  if (prodIds.length > 0 && prodIds.every((pid) => excluded.has(pid))) {
    // Allow if the lab summary explicitly marks all of those excluded products as optional
    // (indicating a non-excluded built-in/free path, such as UBI Minimal alongside optional Hardened Images).
    const allMarkedOptionalInSummary = prodIds.every((pid) => {
      const meta = excludedMeta.find((p) => p.id === pid);
      return Boolean(meta && mentionsProductInText(summary, meta) && !mentionsRequiredExcludedProduct(summary, [meta]));
    });
    if (!allMarkedOptionalInSummary) return false;
  }
  if (mentionsRequiredExcludedProduct(lab.title, excludedMeta)) return false;
  if (mentionsRequiredExcludedProduct(summary, excludedMeta)) return false;
  const labSlug = docsProductSlug(lab.url);
  if (labSlug) {
    for (const p of excludedMeta) {
      if ((p.tier === 'core-platform' || isAddonTier(p.tier)) && docsProductSlug(p.docs) === labSlug) return false;
    }
  }
  return true;
}

export function isResourceAllowedForStack(
  resource: { title: string; url?: string; products?: string[]; addon_only?: boolean },
  excluded: Set<string>,
  products: StackProductMeta[],
  stackMode: 'all' | 'included-only' = 'all',
  explicitExcluded: string[] = [],
): boolean {
  if (stackMode === 'included-only' && resource.addon_only) return false;
  const effectiveExcluded = explicitExcluded.length > 0 ? new Set([...excluded, ...explicitExcluded]) : excluded;
  if (effectiveExcluded.size === 0) return true;
  if (resource.products && resource.products.length > 0) {
    return resource.products.some((pid) => !effectiveExcluded.has(pid));
  }
  const excludedMeta = products.filter((p) => effectiveExcluded.has(p.id));
  const resSlug = docsProductSlug(resource.url);
  if (resSlug) {
    for (const p of excludedMeta) {
      if ((p.tier === 'core-platform' || isAddonTier(p.tier)) && docsProductSlug(p.docs) === resSlug) return false;
    }
  }
  if (mentionsRequiredExcludedProduct(resource.title, excludedMeta)) return false;
  return true;
}

export function isEffectiveSegment(segment: string): boolean {
  return Boolean(segment) && segment !== 'cross-industry';
}

export function formatVersionLabel(version: string): string {
  return /^[a-z]/i.test(version) || /^\d{4}\b/.test(version) ? version : `v${version}`;
}

export function shouldShowShort(name: string, short?: string): boolean {
  return Boolean(short && !name.toLowerCase().includes(short.toLowerCase()) && !name.includes('('));
}

export function filterQuestionsForSegment(questions: QuestionJoined[], segment: string): QuestionJoined[] {
  if (!isEffectiveSegment(segment)) return questions;
  return questions.filter((q) => !q.segments || q.segments.length === 0 || q.segments.includes(segment));
}

export function filterRegulations(regulations: RegulationRef[], segment: string, region: string): RegulationRef[] {
  if (!isEffectiveSegment(segment)) return [];
  return regulations.filter((r) => {
    if (!r.segments.includes(segment)) return false;
    if (!region) return true;
    return r.region === region || Boolean(r.countries?.includes(region));
  });
}

export function filterDemosForAudiences(
  demos: BuiltDemoPage[],
  selectedAudienceIds: string[],
  audienceMap: Map<string, AudienceDef>,
): BuiltDemoPage[] {
  if (selectedAudienceIds.length === 0) return demos;
  const selectedDefs = selectedAudienceIds.map((id) => audienceMap.get(id)).filter((a): a is AudienceDef => Boolean(a));
  const onlyExecutives = selectedDefs.length > 0 && selectedDefs.every((a) => a.group === 'executive');
  const maxExecMinutes = onlyExecutives
    ? Math.min(...selectedDefs.map((a) => a.first_demo_minutes ?? 5))
    : Infinity;

  return demos.filter((d) => {
    if (!d.audiences.some((a) => selectedAudienceIds.includes(a))) return false;
    if (onlyExecutives) {
      if (!d.is_demo) return false;
      if ((d.minutes ?? Infinity) > maxExecMinutes) return false;
    }
    return true;
  });
}

export function filterLabsForAudiences(labs: LabRef[], selectedAudienceIds: string[]): LabRef[] {
  if (selectedAudienceIds.length === 0) return labs;
  return labs.filter((l) => !l.audiences || l.audiences.length === 0 || l.audiences.some((a) => selectedAudienceIds.includes(a)));
}

export interface AudienceBlock {
  audience: AudienceDef;
  mode: 'override' | 'outcomes' | 'practitioner' | 'default';
  overrideText?: string;
  outcomes?: { capabilityName: string; risk: string; metric: string; effort: string; money: string }[];
  defaultAnswer?: string;
  firstDemo?: BuiltDemoPage;
}

export function resolveAudienceBlocks(
  question: QuestionJoined,
  selectedAudienceIds: string[],
  audienceMap: Map<string, AudienceDef>,
  isCapAllowed?: (capId: string) => boolean,
): AudienceBlock[] {
  const blocks: AudienceBlock[] = [];
  let sharedOutcomesBlock: AudienceBlock | null = null;
  let sharedDefaultBlock: AudienceBlock | null = null;

  const mergeDefaultBlock = (aud: AudienceDef, mode: 'practitioner' | 'default', firstDemo?: BuiltDemoPage) => {
    if (sharedDefaultBlock) {
      sharedDefaultBlock.audience = {
        ...sharedDefaultBlock.audience,
        name: `${sharedDefaultBlock.audience.name} · ${aud.name}`,
      };
      if (mode === 'practitioner') sharedDefaultBlock.mode = 'practitioner';
      if (!sharedDefaultBlock.firstDemo && firstDemo) sharedDefaultBlock.firstDemo = firstDemo;
      return;
    }
    sharedDefaultBlock = {
      audience: aud,
      mode,
      defaultAnswer: question.answer,
      ...(firstDemo ? { firstDemo } : {}),
    };
    blocks.push(sharedDefaultBlock);
  };

  for (const audId of selectedAudienceIds) {
    const aud = audienceMap.get(audId);
    if (!aud) continue;

    // Rule 1: question.audiences.<id> override (always distinct per role)
    if (question.audiences && question.audiences[audId]) {
      blocks.push({
        audience: aud,
        mode: 'override',
        overrideText: question.audiences[audId],
      });
      continue;
    }

    // Rule 2: executive & manager -> deduplicated shared capability outcomes
    if (aud.group === 'executive' || aud.group === 'manager') {
      const outcomes = question.capability_details
        .filter((c) => Boolean(c.outcomes) && (!isCapAllowed || isCapAllowed(c.id)))
        .map((c) => ({
          capabilityName: c.name,
          risk: c.outcomes!.risk,
          metric: c.outcomes!.metric,
          effort: c.outcomes!.effort,
          money: c.outcomes!.money,
        }));
      if (outcomes.length > 0) {
        if (sharedOutcomesBlock) {
          sharedOutcomesBlock.audience = {
            ...sharedOutcomesBlock.audience,
            name: `${sharedOutcomesBlock.audience.name} · ${aud.name}`,
          };
        } else {
          sharedOutcomesBlock = { audience: aud, mode: 'outcomes', outcomes };
          blocks.push(sharedOutcomesBlock);
        }
      } else {
        mergeDefaultBlock(aud, 'default');
      }
      continue;
    }

    // Rule 3: practitioner -> deduplicated default answer + first offered demo
    const offered = filterDemosForAudiences(question.demos, [audId], audienceMap);
    mergeDefaultBlock(aud, 'practitioner', offered[0]);
  }
  return blocks;
}

export function orderTracksForSegment<T extends { order: number; featured_for?: string[] }>(
  tracks: T[],
  segment: string,
): T[] {
  if (!isEffectiveSegment(segment)) {
    return tracks.slice().sort((a, b) => a.order - b.order);
  }
  const featured = tracks.filter((t) => t.featured_for?.includes(segment)).sort((a, b) => a.order - b.order);
  const rest = tracks.filter((t) => !t.featured_for?.includes(segment)).sort((a, b) => a.order - b.order);
  return [...featured, ...rest];
}
