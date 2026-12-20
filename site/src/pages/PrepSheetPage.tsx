import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Content,
  Flex,
  FlexItem,
  Label,
  List,
  ListItem,
  PageSection,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { copyTextToClipboard } from '../lib/clipboard';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import {
  computeExcludedProductSet,
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  formatVersionLabel,
  isAddonTier,
  isCapabilityAllowedForStack,
  isDemoAllowedForStack,
  isEffectiveSegment,
  isLabAllowedForStack,
  isResourceAllowedForStack,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function PrepSheetPage() {
  const { trackId = '' } = useParams();
  const { meta, catalog, portfolio, filters, setStackAll, buildHref } = useApp();
  const [track, setTrack] = useState<BuiltTrackPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const copyGenRef = useRef(0);
  const [showAllDemos, setShowAllDemos] = useState(false);
  const [expandedFrameworks, setExpandedFrameworks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    copyGenRef.current += 1;
    setCopied(false);
    setShowAllDemos(false);
    setExpandedFrameworks({});
    loadTrackPage(trackId)
      .then((d) => {
        if (active) {
          setTrack(d);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => {
      active = false;
      copyGenRef.current += 1;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [trackId]);

  const audienceMap = useMemo(
    () => new Map((catalog?.audiences ?? []).map((a) => [a.id, a])),
    [catalog],
  );
  const stageOrder = useMemo(
    () => new Map((catalog?.vocab.stages ?? []).map((s, idx) => [s.key, idx])),
    [catalog],
  );
  const stageLabels = useMemo(
    () => new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label])),
    [catalog],
  );
  const maturityMap = useMemo(
    () => new Map((catalog?.vocab.maturity ?? []).map((m) => [m.key, m])),
    [catalog],
  );
  const resLabels = useMemo(
    () => new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label])),
    [catalog],
  );

  if (loading || (!error && track?.id !== trackId)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !track || !catalog) {
    return <PageErrorState message={error} />;
  }

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effSeg ? catalog.segments.find((s) => s.id === effSeg) : undefined;
  const segQuestions = filterQuestionsForSegment(track.questions, effSeg);

  const trackProductsMap = new Map<string, StackProductMeta>();
  const capProductsMap = new Map<string, string[]>();
  const labProductsMap = new Map<string, string[]>();
  for (const q of segQuestions) {
    for (const f of q.features) {
      if (!trackProductsMap.has(f.product)) {
        trackProductsMap.set(f.product, {
          id: f.product,
          short: f.product_short,
          name: f.product_name,
          tier: f.product_tier ?? 'add-on-product',
          docs: f.docs_url,
        });
      }
    }
    for (const cd of q.capability_details ?? []) {
      const cProds = [...new Set((cd.features ?? []).map((fid) => fid.split('/')[0]))];
      capProductsMap.set(cd.id, cProds);
      for (const lk of cd.labs ?? []) {
        const prev = labProductsMap.get(lk) ?? [];
        labProductsMap.set(lk, [...new Set([...prev, ...cProds])]);
      }
    }
  }
  const trackProducts = [...trackProductsMap.values()];
  const excludedProducts = computeExcludedProductSet(
    trackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const isIncludedOnlyActive =
    filters.stackMode === 'included-only' && filters.excludedProducts.length === 0;
  const portfolioNameById = new Map((portfolio?.products ?? []).map((p) => [p.id, p.name]));
  const extraExcludedNames = filters.excludedProducts.map(
    (id) => trackProductsMap.get(id)?.name ?? portfolioNameById.get(id) ?? id,
  );
  const excludedProductNames =
    extraExcludedNames.length > 0
      ? extraExcludedNames
      : trackProducts.filter((p) => excludedProducts.has(p.id)).map((p) => p.name);

  const questions = segQuestions.filter(
    (q) => q.features.length === 0 || q.features.some((f) => !excludedProducts.has(f.product)),
  );
  const regulations = filterRegulations(track.regulations, effSeg, filters.region);

  // Oldest reviewed date among files shown
  const reviewedDates = [
    track.reviewed,
    ...questions.map((q) => q.reviewed),
    ...questions.flatMap((q) => q.features.filter((f) => !excludedProducts.has(f.product)).map((f) => f.reviewed)),
  ].filter((d): d is string => Boolean(d));
  const oldestReviewed = reviewedDates.sort()[0];

  // Audience framing across all questions (never duplicate q.answer or shared executive outcomes verbatim)
  const audienceBlocks = filters.audiences
    .map((aid) => {
      const aud = audienceMap.get(aid);
      if (!aud) return null;
      const overrides = questions
        .filter((q) => Boolean(q.audiences?.[aid]))
        .map((q) => ({ questionId: q.id, questionText: q.text, text: q.audiences![aid] }));
      if (overrides.length === 0) return null;
      return { audience: aud, overrides };
    })
    .filter((b): b is NonNullable<typeof b> => b !== null);
  const hasExecOrManager = filters.audiences.some((aid) => {
    const g = audienceMap.get(aid)?.group;
    return g === 'executive' || g === 'manager';
  });
  const sharedExecOutcomeMap = new Map<
    string,
    { capabilityName: string; risk: string; metric: string; effort: string; money: string }
  >();
  if (hasExecOrManager) {
    for (const q of questions) {
      for (const cd of q.capability_details ?? []) {
        if (!isCapabilityAllowedForStack(cd.id, capProductsMap, excludedProducts)) continue;
        if (cd.outcomes && !sharedExecOutcomeMap.has(cd.id)) {
          sharedExecOutcomeMap.set(cd.id, { capabilityName: cd.name, ...cd.outcomes });
        }
      }
    }
  }
  const sharedExecOutcomes = [...sharedExecOutcomeMap.values()];
  const trackSegmentNote = effSeg ? track.segment_notes?.[effSeg] : undefined;

  // What to show: de-duplicated demos ordered by earliest stage, max 3
  const demoMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
  for (const q of questions) {
    for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
      if (!demoMap.has(d.id) && isDemoAllowedForStack(d, capProductsMap, excludedProducts, trackProducts)) {
        demoMap.set(d.id, d);
      }
    }
  }
  const allDemos = [...demoMap.values()]
    .sort((a, b) => (stageOrder.get(a.earliest_stage ?? '') ?? 99) - (stageOrder.get(b.earliest_stage ?? '') ?? 99));
  const whatToShow = showAllDemos ? allDemos : allDemos.slice(0, 3);

  // Controls de-duplicated and grouped by framework
  const controlMap = new Map<string, BuiltTrackPage['questions'][number]['controls'][number]>();
  for (const q of questions) {
    for (const c of q.controls) {
      if (!controlMap.has(c.id)) controlMap.set(c.id, c);
    }
  }
  const controls = [...controlMap.values()];
  const controlsByFramework = new Map<
    string,
    { id: string; name: string; items: BuiltTrackPage['questions'][number]['controls'] }
  >();
  for (const c of controls) {
    const grp = controlsByFramework.get(c.framework) ?? { id: c.framework, name: c.framework_name, items: [] };
    grp.items.push(c);
    controlsByFramework.set(c.framework, grp);
  }
  const frameworkGroups = [...controlsByFramework.values()].sort((a, b) => a.name.localeCompare(b.name));

  // Gaps + non-GA features
  const gapMap = new Map<string, BuiltTrackPage['gaps'][number]>();
  for (const g of track.gaps) gapMap.set(g.id, g);
  for (const q of questions) for (const g of q.gaps) gapMap.set(g.id, g);
  const gaps = [...gapMap.values()];

  const nonGaMap = new Map<string, BuiltTrackPage['questions'][number]['features'][number]>();
  for (const q of questions) {
    for (const f of q.features) {
      if (f.maturity !== 'ga' && !excludedProducts.has(f.product) && !nonGaMap.has(f.id)) {
        nonGaMap.set(f.id, f);
      }
    }
  }
  const nonGaFeatures = [...nonGaMap.values()];

  // Labs & resources: ONLY curated track items allowed for active customer stack
  const labs = filterLabsForAudiences(track.labs, filters.audiences).filter((l) =>
    isLabAllowedForStack(l, labProductsMap, excludedProducts, trackProducts),
  );
  const addonProductIds = trackProducts.filter((p) => isAddonTier(p.tier)).map((p) => p.id);
  const allAddonsExcluded =
    addonProductIds.length > 0 && addonProductIds.every((id) => excludedProducts.has(id));
  const resources = track.resources.filter((r) =>
    isResourceAllowedForStack(
      r,
      excludedProducts,
      trackProducts,
      filters.stackMode === 'included-only' || allAddonsExcluded ? 'included-only' : 'all',
      filters.excludedProducts,
    ),
  );

  const builtDate = meta?.built.slice(0, 10) ?? '';

  const buildMarkdown = () => {
    const lines: string[] = [
      `# ${strings.prepSheet.heading}: ${segObj ? `${segObj.name} · ` : ''}${track.name}`,
      '',
      `- ${strings.common.built}: ${builtDate}`,
      ...(oldestReviewed ? [`- ${strings.prepSheet.oldestReview}: ${oldestReviewed}`] : []),
      ...(isIncludedOnlyActive
        ? [`- ${strings.trackPage.customerStack.label}: ${strings.trackPage.customerStack.includedOnly}`]
        : filters.stackMode === 'included-only' && extraExcludedNames.length > 0
          ? [
              `- ${strings.trackPage.customerStack.label}: ${strings.trackPage.customerStack.includedOnly} (also excluded: ${extraExcludedNames.join(', ')})`,
            ]
          : excludedProductNames.length > 0
            ? [`- ${strings.trackPage.customerStack.label} (excluded): ${excludedProductNames.join(', ')}`]
            : []),
      '',
    ];
    if (trackSegmentNote) {
      lines.push(`**${segObj?.name ?? effSeg} focus:** ${trackSegmentNote}`, '');
    }
    if (track.story) {
      lines.push(
        `## ${strings.prepSheet.storyHeading}`,
        `**${track.story.headline}**`,
        `- ${strings.prepSheet.storyToday}: ${track.story.today}`,
        `- ${strings.prepSheet.storyIfNothingChanges}: ${track.story.if_nothing_changes}`,
        `- ${strings.prepSheet.storyAfter}: ${track.story.after}`,
        '',
      );
    }
    if (questions.length > 0) {
      lines.push(`## ${strings.prepSheet.questionsHeading}`);
      for (const q of questions) {
        lines.push(`### ${q.text}`);
        if (q.why_they_ask) lines.push(`*${strings.trackPage.whyTheyAsk}:* ${q.why_they_ask}`);
        if (effSeg && q.segment_notes?.[effSeg]) {
          lines.push(`*${segObj?.name ?? effSeg} note:* ${q.segment_notes[effSeg]}`);
        }
        lines.push(q.answer, '');
      }
    }
    if (audienceBlocks.length > 0 || sharedExecOutcomes.length > 0) {
      lines.push(`## ${strings.prepSheet.audienceFramingHeading}`);
      for (const blk of audienceBlocks) {
        lines.push(`### ${blk.audience.name}`);
        for (const ov of blk.overrides) {
          lines.push(`- **${ov.questionText}** — ${ov.text}`);
        }
        lines.push('');
      }
      if (sharedExecOutcomes.length > 0) {
        lines.push(`### ${strings.prepSheet.executiveOutcomesHeading}`);
        for (const o of sharedExecOutcomes) {
          lines.push(`- **${o.capabilityName}**: ${o.risk} | ${o.metric} | ${o.effort} | ${o.money}`);
        }
        lines.push('');
      }
    }
    if (allDemos.length > 0) {
      lines.push(`## ${strings.prepSheet.whatToShowHeading}`);
      for (const d of allDemos) {
        const st = d.earliest_stage ? `[${stageLabels.get(d.earliest_stage) ?? d.earliest_stage}] ` : '';
        lines.push(`- ${st}**${d.title}**${d.minutes ? ` (${d.minutes} min)` : ''}: ${d.proof}`);
      }
      lines.push('');
    }
    if (controls.length > 0 || regulations.length > 0) {
      lines.push(`## ${strings.prepSheet.frameworksHeading}`);
      for (const grp of frameworkGroups) {
        const list = grp.items
          .map((c) => `${c.key} (${resLabels.get(c.resolution) ?? c.resolution})`)
          .join(', ');
        lines.push(`- **${grp.name}** (${grp.items.length}): ${list}`);
      }
      for (const r of regulations) {
        lines.push(`- **${r.name}** (${resLabels.get(r.resolution) ?? r.resolution})`);
      }
      lines.push('');
    }
    if (gaps.length > 0 || nonGaFeatures.length > 0) {
      lines.push(`## ${strings.prepSheet.sayItHonestlyHeading}`);
      for (const g of gaps) lines.push(`- ${g.statement}`);
      for (const f of nonGaFeatures) {
        const m = maturityMap.get(f.maturity);
        const sinceTxt = f.since ? ` (Since ${formatVersionLabel(f.since)})` : '';
        const supportTxt = f.support ? ` — Verified scope & limits: ${f.support}` : '';
        lines.push(`- ${f.product_name} — ${f.name}${sinceTxt} (${m?.label ?? f.maturity}): ${m?.guidance ?? ''}${supportTxt}`);
      }
      lines.push('');
    }
    if (labs.length > 0 || resources.length > 0) {
      lines.push(`## ${strings.prepSheet.beforeTheMeetingHeading}`);
      for (const l of labs) lines.push(`- Lab: ${l.title} (${l.url})`);
      for (const r of resources) lines.push(`- Resource: ${r.title} (${r.url})`);
      lines.push('');
    }
    return lines.join('\n');
  };

  const handleCopyMarkdown = () => {
    const gen = ++copyGenRef.current;
    void copyTextToClipboard(buildMarkdown()).then((ok) => {
      if (!ok || gen !== copyGenRef.current) return;
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        if (gen === copyGenRef.current) setCopied(false);
      }, 1500);
    });
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Flex
            justifyContent={{ default: 'justifyContentSpaceBetween' }}
            alignItems={{ default: 'alignItemsCenter' }}
            flexWrap={{ default: 'wrap' }}
            spaceItems={{ default: 'spaceItemsMd' }}
          >
            <FlexItem>
              <Title headingLevel="h1" size="2xl">
                {strings.prepSheet.heading}: {segObj ? `${segObj.name} · ` : ''}
                {track.name}
              </Title>
              <div className="spk-meta-line" style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                <span>
                  {strings.common.built}: {builtDate}
                </span>
                {oldestReviewed && (
                  <span className="spk-meta-dot">
                    {strings.prepSheet.oldestReview}: {oldestReviewed}
                  </span>
                )}
                {isIncludedOnlyActive ? (
                  <span className="spk-meta-dot">
                    {strings.trackPage.customerStack.label}: {strings.trackPage.customerStack.includedOnly}
                  </span>
                ) : filters.stackMode === 'included-only' && extraExcludedNames.length > 0 ? (
                  <span className="spk-meta-dot">
                    {strings.trackPage.customerStack.label}: {strings.trackPage.customerStack.includedOnly} (also excluded:{' '}
                    {extraExcludedNames.join(', ')})
                  </span>
                ) : excludedProductNames.length > 0 ? (
                  <span className="spk-meta-dot">
                    {strings.trackPage.customerStack.label} (excluded): {excludedProductNames.join(', ')}
                  </span>
                ) : null}
              </div>
            </FlexItem>
            <FlexItem className="spk-no-print">
              <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                <FlexItem>
                  <Button variant="primary" onClick={() => window.print()}>
                    {strings.common.print}
                  </Button>
                </FlexItem>
                <FlexItem>
                  <Button variant="secondary" onClick={handleCopyMarkdown}>
                    {copied ? strings.common.copied : strings.common.copyAsMarkdown}
                  </Button>
                </FlexItem>
                <FlexItem>
                  <Button
                    variant="link"
                    component={(props) => <Link {...props} to={buildHref(`/track/${track.id}`)} />}
                  >
                    {strings.common.back}
                  </Button>
                </FlexItem>
              </Flex>
            </FlexItem>
          </Flex>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>

        {trackSegmentNote && (
          <StackItem>
            <Alert component="div" isInline variant="info" title={`${segObj?.name ?? effSeg} focus`}>
              <div className="spk-prose">
                <MarkdownText text={trackSegmentNote} />
              </div>
            </Alert>
          </StackItem>
        )}

        {track.story && (
          <StackItem>
            <Card>
              <CardTitle>{strings.prepSheet.storyHeading}</CardTitle>
              <CardBody>
                <Content>
                  <p>
                    <strong>{track.story.headline}</strong>
                  </p>
                  <p>
                    <strong>{strings.prepSheet.storyToday}:</strong> {track.story.today}
                  </p>
                  <p>
                    <strong>{strings.prepSheet.storyIfNothingChanges}:</strong> {track.story.if_nothing_changes}
                  </p>
                  <p>
                    <strong>{strings.prepSheet.storyAfter}:</strong> {track.story.after}
                  </p>
                </Content>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <Title headingLevel="h2" size="xl">
            {strings.prepSheet.questionsHeading}
          </Title>
          {questions.length === 0 ? (
            <Alert
              component="div"
              isInline
              variant="info"
              title={
                excludedProducts.size > 0
                  ? strings.trackPage.allQuestionsExcludedStack
                  : strings.trackPage.noQuestions
              }
            >
              {excludedProducts.size > 0 && (
                <Button variant="link" isInline onClick={setStackAll}>
                  {strings.trackPage.customerStack.allStack}
                </Button>
              )}
            </Alert>
          ) : (
            <Stack hasGutter>
              {questions.map((q) => (
                <StackItem key={q.id}>
                  <Card isCompact>
                    <CardTitle>{q.text}</CardTitle>
                    <CardBody>
                      {q.why_they_ask && (
                        <p className="spk-prose" style={{ marginTop: 0, marginBottom: 'var(--pf-t--global--spacer--xs)', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                          <strong>{strings.trackPage.qaPainLabel}:</strong> {q.why_they_ask}
                        </p>
                      )}
                      {effSeg && q.segment_notes?.[effSeg] && (
                        <p className="spk-prose" style={{ marginTop: 0, marginBottom: 'var(--pf-t--global--spacer--xs)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                          <strong>{segObj?.name ?? effSeg} note:</strong> {q.segment_notes[effSeg]}
                        </p>
                      )}
                      <div className="spk-prose">
                        <MarkdownText text={q.answer} />
                      </div>
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
            </Stack>
          )}
        </StackItem>

        {(audienceBlocks.length > 0 || sharedExecOutcomes.length > 0) && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.audienceFramingHeading}
            </Title>
            <Stack hasGutter>
              {audienceBlocks.map((blk) => (
                <StackItem key={blk.audience.id}>
                  <Card isCompact>
                    <CardTitle>{blk.audience.name}</CardTitle>
                    <CardBody>
                      <List>
                        {blk.overrides.map((ov) => (
                          <ListItem key={ov.questionId}>
                            <strong>{ov.questionText}:</strong>{' '}
                            <MarkdownText text={ov.text} />
                          </ListItem>
                        ))}
                      </List>
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
              {sharedExecOutcomes.length > 0 && (
                <StackItem>
                  <Card isCompact>
                    <CardTitle>{strings.prepSheet.executiveOutcomesHeading}</CardTitle>
                    <CardBody>
                      <List>
                        {sharedExecOutcomes.map((o) => (
                          <ListItem key={o.capabilityName}>
                            <strong>{o.capabilityName}:</strong> {o.risk} {o.metric} {o.effort} {o.money}
                          </ListItem>
                        ))}
                      </List>
                    </CardBody>
                  </Card>
                </StackItem>
              )}
            </Stack>
          </StackItem>
        )}

        {whatToShow.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.whatToShowHeading}
            </Title>
            <List>
              {whatToShow.map((d) => (
                <ListItem key={d.id}>
                  {d.earliest_stage && (
                    <Label isCompact color="blue">
                      {stageLabels.get(d.earliest_stage) ?? d.earliest_stage}
                    </Label>
                  )}{' '}
                  <strong>{d.title}</strong>
                  {d.minutes !== undefined && ` (${d.minutes} ${strings.common.minutesShort})`}: {d.proof}
                </ListItem>
              ))}
            </List>
            {allDemos.length > 3 && (
              <Button
                variant="link"
                isInline
                onClick={() => setShowAllDemos((prev) => !prev)}
                style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}
              >
                {showAllDemos
                  ? 'Show top 3 demos'
                  : `Show all ${allDemos.length} demos (+${allDemos.length - 3} more)`}
              </Button>
            )}
          </StackItem>
        )}

        {(controls.length > 0 || regulations.length > 0) && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.frameworksHeading}
            </Title>
            <Card isCompact>
              <CardBody>
                <div className="spk-flat-list">
                  {frameworkGroups.map((grp) => (
                    <div key={grp.id} className="spk-flat-item">
                      <div>
                        <Link to={buildHref(`/framework/${grp.id}`)}>
                          <strong>{grp.name}</strong>
                        </Link>{' '}
                        <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                          ({grp.items.length} {strings.frameworksPage.controlsCount})
                        </span>
                      </div>
                      <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                        {(expandedFrameworks[grp.id] ? grp.items : grp.items.slice(0, 10)).map((c, idx) => (
                          <span key={c.id}>
                            {idx > 0 ? ' · ' : ''}
                            <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                              {c.key}
                            </Link>
                            <span style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                              {' '}({resLabels.get(c.resolution) ?? c.resolution})
                            </span>
                          </span>
                        ))}
                        {grp.items.length > 10 && (
                          <>
                            {' · '}
                            <Button
                              variant="link"
                              isInline
                              onClick={() =>
                                setExpandedFrameworks((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))
                              }
                            >
                              {expandedFrameworks[grp.id]
                                ? 'Show fewer controls'
                                : `Show all ${grp.items.length} controls (+${grp.items.length - 10} more)`}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {regulations.length > 0 && (
                    <div className="spk-flat-item">
                      <strong>{strings.trackPage.segmentRegulations}:</strong>{' '}
                      {regulations.map((r, idx) => (
                        <span key={r.id}>
                          {idx > 0 ? ' · ' : ''}
                          <Link to={buildHref(`/regulation/${r.region}/${r.id.split('/')[1] ?? r.id}`)}>{r.name}</Link>
                          <span style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                            {' '}({resLabels.get(r.resolution) ?? r.resolution})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {(gaps.length > 0 || nonGaFeatures.length > 0) && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.sayItHonestlyHeading}
            </Title>
            <List>
              {gaps.map((g) => (
                <ListItem key={g.id}>{g.statement}</ListItem>
              ))}
              {nonGaFeatures.map((f) => {
                const m = maturityMap.get(f.maturity);
                return (
                  <ListItem key={f.id}>
                    <strong>
                      {f.product_name} — {f.name}
                    </strong>
                    {f.since && (
                      <span style={{ color: 'var(--pf-t--global--text--color--subtle)', marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                        (Since {formatVersionLabel(f.since)})
                      </span>
                    )}{' '}
                    <MaturityLabel maturityKey={f.maturity} support={f.support} /> {m?.guidance}
                    {f.support && (
                      <div
                        style={{
                          marginTop: '3px',
                          fontSize: 'var(--pf-t--global--font--size--sm)',
                          color: 'var(--pf-t--global--text--color--subtle)',
                        }}
                      >
                        <strong>Verified scope &amp; limits:</strong> {f.support}
                      </div>
                    )}
                  </ListItem>
                );
              })}
            </List>
          </StackItem>
        )}

        {(labs.length > 0 || resources.length > 0) && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.beforeTheMeetingHeading}
            </Title>
            <List>
              {labs.map((l) => (
                <ListItem key={l.key}>
                  <Link to={buildHref(`/lab/${l.key}`)}>
                    {l.title}
                  </Link>
                </ListItem>
              ))}
              {resources.map((r) => (
                <ListItem key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.title}
                  </a>
                </ListItem>
              ))}
            </List>
          </StackItem>
        )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
