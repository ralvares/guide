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
  LabelGroup,
  List,
  ListItem,
  PageSection,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import {
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  isEffectiveSegment,
  resolveAudienceBlocks,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function PrepSheetPage() {
  const { trackId = '' } = useParams();
  const { meta, catalog, filters, buildHref } = useApp();
  const [track, setTrack] = useState<BuiltTrackPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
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

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !track || !catalog) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effSeg ? catalog.segments.find((s) => s.id === effSeg) : undefined;
  const questions = filterQuestionsForSegment(track.questions, effSeg);
  const regulations = filterRegulations(track.regulations, effSeg, filters.region);

  // Oldest reviewed date among files shown
  const reviewedDates = [
    track.reviewed,
    ...questions.map((q) => q.reviewed),
    ...questions.flatMap((q) => q.features.map((f) => f.reviewed)),
  ].filter((d): d is string => Boolean(d));
  const oldestReviewed = reviewedDates.sort()[0];

  // Audience framing for the first question
  const firstQ = questions[0];
  const audienceBlocks = firstQ ? resolveAudienceBlocks(firstQ, filters.audiences, audienceMap) : [];

  // What to show: de-duplicated demos ordered by earliest stage, max 3
  const demoMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
  for (const q of questions) {
    for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
      if (!demoMap.has(d.id)) demoMap.set(d.id, d);
    }
  }
  const whatToShow = [...demoMap.values()]
    .sort((a, b) => (stageOrder.get(a.earliest_stage ?? '') ?? 99) - (stageOrder.get(b.earliest_stage ?? '') ?? 99))
    .slice(0, 3);

  // Controls de-duplicated
  const controlMap = new Map<string, BuiltTrackPage['questions'][number]['controls'][number]>();
  for (const q of questions) {
    for (const c of q.controls) {
      if (!controlMap.has(c.id)) controlMap.set(c.id, c);
    }
  }
  const controls = [...controlMap.values()];

  // Gaps + non-GA features
  const gapMap = new Map<string, BuiltTrackPage['gaps'][number]>();
  for (const g of track.gaps) gapMap.set(g.id, g);
  for (const q of questions) for (const g of q.gaps) gapMap.set(g.id, g);
  const gaps = [...gapMap.values()];

  const nonGaMap = new Map<string, BuiltTrackPage['questions'][number]['features'][number]>();
  for (const q of questions) {
    for (const f of q.features) {
      if (f.maturity !== 'ga' && !nonGaMap.has(f.id)) nonGaMap.set(f.id, f);
    }
  }
  const nonGaFeatures = [...nonGaMap.values()];

  // Labs
  const labMap = new Map<string, BuiltTrackPage['labs'][number]>();
  for (const l of track.labs) labMap.set(l.key, l);
  for (const q of questions) for (const l of q.labs) labMap.set(l.key, l);
  const labs = filterLabsForAudiences([...labMap.values()], filters.audiences);

  const builtDate = meta?.built.slice(0, 10) ?? '';

  const buildMarkdown = () => {
    const lines: string[] = [
      `# ${strings.prepSheet.heading}: ${segObj ? `${segObj.name} · ` : ''}${track.name}`,
      '',
      `- ${strings.common.built}: ${builtDate}`,
      ...(oldestReviewed ? [`- ${strings.prepSheet.oldestReview}: ${oldestReviewed}`] : []),
      '',
    ];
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
    lines.push(`## ${strings.prepSheet.questionsHeading}`);
    for (const q of questions) {
      lines.push(`### ${q.text}`, q.answer, '');
    }
    if (audienceBlocks.length > 0) {
      lines.push(`## ${strings.prepSheet.audienceFramingHeading}`);
      for (const blk of audienceBlocks) {
        lines.push(`### ${blk.audience.name}`);
        if (blk.overrideText) lines.push(blk.overrideText);
        else if (blk.outcomes) {
          for (const o of blk.outcomes) {
            lines.push(`- **${o.capabilityName}**: ${o.risk} | ${o.metric} | ${o.effort} | ${o.money}`);
          }
        } else if (blk.defaultAnswer) lines.push(blk.defaultAnswer);
        lines.push('');
      }
    }
    if (whatToShow.length > 0) {
      lines.push(`## ${strings.prepSheet.whatToShowHeading}`);
      for (const d of whatToShow) {
        const st = d.earliest_stage ? `[${stageLabels.get(d.earliest_stage) ?? d.earliest_stage}] ` : '';
        lines.push(`- ${st}**${d.title}**${d.minutes ? ` (${d.minutes} min)` : ''}: ${d.proof}`);
      }
      lines.push('');
    }
    if (controls.length > 0 || regulations.length > 0) {
      lines.push(`## ${strings.prepSheet.frameworksHeading}`);
      for (const c of controls) lines.push(`- ${c.framework_name} ${c.key}: ${c.title} (${c.resolution})`);
      for (const r of regulations) lines.push(`- ${r.name} (${r.resolution})`);
      lines.push('');
    }
    if (gaps.length > 0 || nonGaFeatures.length > 0) {
      lines.push(`## ${strings.prepSheet.sayItHonestlyHeading}`);
      for (const g of gaps) lines.push(`- ${g.statement}`);
      for (const f of nonGaFeatures) {
        const m = maturityMap.get(f.maturity);
        lines.push(`- ${f.product_short} — ${f.name} (${m?.label ?? f.maturity}): ${m?.guidance ?? ''}`);
      }
      lines.push('');
    }
    if (labs.length > 0 || track.resources.length > 0) {
      lines.push(`## ${strings.prepSheet.beforeTheMeetingHeading}`);
      for (const l of labs) lines.push(`- Lab: ${l.title} (${l.url})`);
      for (const r of track.resources) lines.push(`- Resource: ${r.title} (${r.url})`);
      lines.push('');
    }
    return lines.join('\n');
  };

  const handleCopyMarkdown = () => {
    void navigator.clipboard?.writeText(buildMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
              <LabelGroup>
                <Label variant="outline">
                  {strings.common.built}: {builtDate}
                </Label>
                {oldestReviewed && (
                  <Label variant="outline">
                    {strings.prepSheet.oldestReview}: {oldestReviewed}
                  </Label>
                )}
              </LabelGroup>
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
          <Stack hasGutter>
            {questions.map((q) => (
              <StackItem key={q.id}>
                <Card isCompact>
                  <CardTitle>{q.text}</CardTitle>
                  <CardBody>
                    <MarkdownText text={q.answer} />
                  </CardBody>
                </Card>
              </StackItem>
            ))}
          </Stack>
        </StackItem>

        {audienceBlocks.length > 0 && (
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
                      {blk.overrideText && <MarkdownText text={blk.overrideText} />}
                      {blk.outcomes && (
                        <List>
                          {blk.outcomes.map((o) => (
                            <ListItem key={o.capabilityName}>
                              <strong>{o.capabilityName}:</strong> {o.risk} {o.metric} {o.effort} {o.money}
                            </ListItem>
                          ))}
                        </List>
                      )}
                      {blk.defaultAnswer && <MarkdownText text={blk.defaultAnswer} />}
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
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
          </StackItem>
        )}

        {(controls.length > 0 || regulations.length > 0) && (
          <StackItem>
            <Title headingLevel="h2" size="xl">
              {strings.prepSheet.frameworksHeading}
            </Title>
            <LabelGroup>
              {controls.map((c) => (
                <Label key={c.id} variant="outline">
                  {c.framework_name} {c.key} ({c.resolution})
                </Label>
              ))}
              {regulations.map((r) => (
                <Label key={r.id} color="blue">
                  {r.name}
                </Label>
              ))}
            </LabelGroup>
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
                      {f.product_short} — {f.name}
                    </strong>{' '}
                    <MaturityLabel maturityKey={f.maturity} /> {m?.guidance}
                  </ListItem>
                );
              })}
            </List>
          </StackItem>
        )}

        {(labs.length > 0 || track.resources.length > 0) && (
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
              {track.resources.map((r) => (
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
