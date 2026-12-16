import type { BuiltCatalog, BuiltDemoPage, BuiltTrackPage } from '../types/generated';

type AudienceDef = BuiltCatalog['audiences'][number];
type QuestionJoined = BuiltTrackPage['questions'][number];
type RegulationRef = BuiltTrackPage['regulations'][number];
type LabRef = BuiltTrackPage['labs'][number];

export function isEffectiveSegment(segment: string): boolean {
  return Boolean(segment) && segment !== 'cross-industry';
}

export function filterQuestionsForSegment(questions: QuestionJoined[], segment: string): QuestionJoined[] {
  if (!isEffectiveSegment(segment)) return questions;
  return questions.filter((q) => !q.segments || q.segments.length === 0 || q.segments.includes(segment));
}

export function getRegionsForSegment(regulations: RegulationRef[], segment: string): string[] {
  if (!isEffectiveSegment(segment)) return [];
  const set = new Set<string>();
  for (const r of regulations) {
    if (r.segments.includes(segment)) {
      set.add(r.region);
    }
  }
  return [...set].sort();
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
): AudienceBlock[] {
  const blocks: AudienceBlock[] = [];
  for (const audId of selectedAudienceIds) {
    const aud = audienceMap.get(audId);
    if (!aud) continue;

    // Rule 1: question.audiences.<id> override
    if (question.audiences && question.audiences[audId]) {
      blocks.push({
        audience: aud,
        mode: 'override',
        overrideText: question.audiences[audId],
      });
      continue;
    }

    // Rule 2: executive & manager -> capability outcomes
    if (aud.group === 'executive' || aud.group === 'manager') {
      const outcomes = question.capability_details
        .filter((c) => Boolean(c.outcomes))
        .map((c) => ({
          capabilityName: c.name,
          risk: c.outcomes!.risk,
          metric: c.outcomes!.metric,
          effort: c.outcomes!.effort,
          money: c.outcomes!.money,
        }));
      if (outcomes.length > 0) {
        blocks.push({ audience: aud, mode: 'outcomes', outcomes });
      } else {
        blocks.push({ audience: aud, mode: 'default', defaultAnswer: question.answer });
      }
      continue;
    }

    // Rule 3: practitioner -> default answer + features + first offered demo
    const offered = filterDemosForAudiences(question.demos, [audId], audienceMap);
    blocks.push({
      audience: aud,
      mode: 'practitioner',
      defaultAnswer: question.answer,
      firstDemo: offered[0],
    });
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
