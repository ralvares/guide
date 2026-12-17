import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Checkbox,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  PageSection,
  Spinner,
  Stack,
  StackItem,
  Title,
  Tooltip,
} from '@patternfly/react-core';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { ProductBreakdown } from '../components/ProductBreakdown';
import { SolutionLayersCard, type SolutionLayers } from '../components/SolutionLayersCard';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import {
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  isEffectiveSegment,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function PrepBuilderPage() {
  const { catalog, filters, setSegment, setAudiences, toggleAudience, buildHref } = useApp();
  const navigate = useNavigate();
  const [selectedTracks, setSelectedTracks] = useState<string[]>([]);
  const [loadedTracks, setLoadedTracks] = useState<BuiltTrackPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [setupExpanded, setSetupExpanded] = useState(true);
  const [excludedProducts, setExcludedProducts] = useState<Set<string>>(() => new Set());

  const toggleTrack = (id: string) => {
    setSelectedTracks((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  useEffect(() => {
    let active = true;
    if (selectedTracks.length === 0) {
      setLoadedTracks([]);
      return;
    }
    setLoading(true);
    Promise.all(selectedTracks.map((id) => loadTrackPage(id)))
      .then((pages) => {
        if (active) {
          setLoadedTracks(pages);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTracks]);

  const audienceMap = useMemo(
    () => new Map((catalog?.audiences ?? []).map((a) => [a.id, a])),
    [catalog],
  );

  // Unique products across selected tracks for live Customer Stack filtering
  const stackProducts = useMemo(() => {
    const map = new Map<string, { id: string; short: string; name: string; tier: string }>();
    for (const tr of loadedTracks) {
      for (const q of tr.questions) {
        for (const f of q.features) {
          if (!map.has(f.product)) {
            map.set(f.product, {
              id: f.product,
              short: f.product_short,
              name: f.product_name,
              tier: f.product_tier ?? 'add-on-product',
            });
          }
        }
      }
    }
    const rank: Record<string, number> = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
    return [...map.values()].sort((a, b) => (rank[a.tier] ?? 9) - (rank[b.tier] ?? 9) || a.short.localeCompare(b.short));
  }, [loadedTracks]);

  const effectiveExcludedProducts = useMemo(() => {
    const activeIds = new Set(stackProducts.map((p) => p.id));
    const next = new Set<string>();
    for (const id of excludedProducts) {
      if (activeIds.has(id)) next.add(id);
    }
    return next;
  }, [excludedProducts, stackProducts]);

  if (!catalog) return null;

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effSeg ? catalog.segments.find((s) => s.id === effSeg) : undefined;
  const audiencesByGroup = {
    executive: catalog.audiences.filter((a) => a.group === 'executive'),
    manager: catalog.audiences.filter((a) => a.group === 'manager'),
    practitioner: catalog.audiences.filter((a) => a.group === 'practitioner'),
  };

  const applyPreset = (ids: string[]) => {
    setAudiences(ids.filter((id) => audienceMap.has(id)));
  };

  const toggleExcludedProduct = (prodId: string) => {
    setExcludedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(prodId)) next.delete(prodId);
      else next.add(prodId);
      return next;
    });
  };

  // Helper to synthesize rich per-track battlecard data directly from single-source-of-truth BuiltTrackPage
  const buildTrackBrief = (t: BuiltTrackPage) => {
    const questions = filterQuestionsForSegment(t.questions, effSeg);
    const regulations = filterRegulations(t.regulations, effSeg, '');

    // Synthesize 4-layer solution breakdown
    const layers: SolutionLayers = {};
    const collectors: Record<keyof SolutionLayers, Set<string>> = {
      process: new Set(),
      architecture: new Set(),
      platform: new Set(),
      products: new Set(),
      partners: new Set(),
    };
    const capMap = new Map<string, BuiltTrackPage['questions'][number]['capability_details'][number]>();
    const featMap = new Map<string, BuiltTrackPage['questions'][number]['features'][number]>();
    const demoMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
    const labMap = new Map<string, BuiltTrackPage['labs'][number]>();
    const controlMap = new Map<string, BuiltTrackPage['questions'][number]['controls'][number]>();
    const gapMap = new Map<string, BuiltTrackPage['gaps'][number]>();

    for (const g of t.gaps) gapMap.set(g.id, g);
    for (const l of t.labs) labMap.set(l.key, l);

    for (const q of questions) {
      for (const g of q.gaps) gapMap.set(g.id, g);
      for (const l of q.labs) labMap.set(l.key, l);
      for (const c of q.controls) controlMap.set(c.id, c);
      for (const f of q.features) featMap.set(f.id, f);
      for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
        demoMap.set(d.id, d);
      }
      for (const cap of q.capability_details) {
        capMap.set(cap.id, cap);
        const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
        if (!sl) continue;
        for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
          if (sl[k] && collectors[k].size < 2) collectors[k].add(sl[k]!);
        }
      }
    }
    for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
      if (collectors[k].size > 0) layers[k] = [...collectors[k]].join(' ');
    }

    // Audience-specific executive outcomes & question framing when roles are selected
    const selectedAuds = filters.audiences
      .map((aid) => audienceMap.get(aid))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    const hasExecOrMgr = selectedAuds.some((a) => a.group === 'executive' || a.group === 'manager');
    const outcomes = [...capMap.values()]
      .filter((c) => Boolean(c.outcomes))
      .map((c) => ({ capName: c.name, ...c.outcomes! }));

    // Filter objections: if audiences selected, prioritize matching objections first
    const objections = [...(t.objections ?? [])].sort((a, b) => {
      const am = a.audiences?.some((x) => filters.audiences.includes(x)) ? 0 : 1;
      const bm = b.audiences?.some((x) => filters.audiences.includes(x)) ? 0 : 1;
      return am - bm;
    });

    return {
      questions,
      regulations,
      layers,
      features: [...featMap.values()],
      demos: [...demoMap.values()],
      labs: filterLabsForAudiences([...labMap.values()], filters.audiences),
      controls: [...controlMap.values()],
      gaps: [...gapMap.values()],
      selectedAuds,
      hasExecOrMgr,
      outcomes,
      objections,
    };
  };

  const buildMarkdown = () => {
    const audNames = filters.audiences.map((id) => audienceMap.get(id)?.name ?? id);
    const lines: string[] = [
      `# ${strings.prepBuilder.heading}${segObj ? ` — ${segObj.name}` : ''}`,
      ...(audNames.length > 0 ? [`**In the room:** ${audNames.join(', ')}`] : []),
      '',
    ];
    for (const t of loadedTracks) {
      const b = buildTrackBrief(t);
      lines.push(`## ${t.name}`, `> ${t.quote}`, '');
      if (effSeg && t.segment_notes?.[effSeg]) {
        lines.push(`**${segObj?.name ?? effSeg} focus:** ${t.segment_notes[effSeg]}`, '');
      }
      if (t.story) {
        lines.push(
          `### 30-Second Story`,
          `**${t.story.headline}**`,
          `- **Today:** ${t.story.today}`,
          `- **If nothing changes:** ${t.story.if_nothing_changes}`,
          `- **After:** ${t.story.after}`,
          '',
        );
      }
      if (Object.keys(b.layers).length > 0) {
        lines.push(`### 4-Layer Solution Breakdown`);
        if (b.layers.process) lines.push(`- **1. People & Process:** ${b.layers.process}`);
        if (b.layers.architecture) lines.push(`- **2. Architecture & Segmentation:** ${b.layers.architecture}`);
        if (b.layers.platform) lines.push(`- **3. Built-in OpenShift & Included Operators:** ${b.layers.platform}`);
        if (b.layers.products) lines.push(`- **4. Add-on Products:** ${b.layers.products}`);
        if (b.layers.partners) lines.push(`- **Partners:** ${b.layers.partners}`);
        lines.push('');
      }
      if (t.discovery?.length) {
        lines.push('### Discovery Questions');
        for (const d of t.discovery) lines.push(`- **Ask:** ${d.ask} _(Listen for: ${d.listen_for})_`);
        lines.push('');
      }
      if (b.objections.length) {
        lines.push('### Top Objections & Replies');
        for (const o of b.objections) lines.push(`- **They say:** "${o.they_say}" → **Reply:** ${o.reply}`);
        lines.push('');
      }
      const activeQuestions = b.questions.filter(
        (q) => q.features.length === 0 || q.features.some((f) => !effectiveExcludedProducts.has(f.product)),
      );
      if (activeQuestions.length) {
        lines.push('### Customer Q&A Cheat Sheet');
        for (const q of activeQuestions) {
          lines.push(`- **${q.text}**`);
          if (q.say_it_like_this) lines.push(`  - *Say it like this:* ${q.say_it_like_this}`);
          lines.push(`  - ${q.answer}`);
        }
        lines.push('');
      }
      if (b.demos.length || b.labs.length) {
        lines.push('### What to Show & Prove');
        for (const d of b.demos) lines.push(`- **Demo:** ${d.title}${d.minutes ? ` (${d.minutes} min)` : ''} — ${d.proof}`);
        for (const l of b.labs) lines.push(`- **Hands-on Lab:** ${l.title} (${l.level})`);
        lines.push('');
      }
      if (b.regulations.length) {
        lines.push(`### Applicable Regulations`, b.regulations.map((r) => `${r.region.toUpperCase()} · ${r.aliases?.[0] ?? r.name}`).join(', '), '');
      }
      if (b.gaps.length) {
        lines.push('### Honest Boundaries');
        for (const g of b.gaps) lines.push(`- **${g.name}:** ${g.statement}${g.mitigation ? ` (${g.mitigation})` : ''}`);
        lines.push('');
      }
    }
    return lines.join('\n');
  };

  const handleCopy = () => {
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
            alignItems={{ default: 'alignItemsFlexStart' }}
            flexWrap={{ default: 'wrap' }}
            spaceItems={{ default: 'spaceItemsMd' }}
          >
            <FlexItem>
              <Title headingLevel="h1" size="2xl">
                {strings.prepBuilder.heading}
              </Title>
              <Content>
                <p>{strings.prepBuilder.subtitle}</p>
              </Content>
            </FlexItem>
            {loadedTracks.length > 0 && (
              <FlexItem className="spk-no-print">
                <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                  <FlexItem>
                    <Button
                      variant="tertiary"
                      onClick={() => setSetupExpanded((v) => !v)}
                    >
                      {setupExpanded ? 'Hide setup' : 'Edit setup'}
                    </Button>
                  </FlexItem>
                  <FlexItem>
                    <Button variant="primary" onClick={() => window.print()}>
                      {strings.common.print}
                    </Button>
                  </FlexItem>
                  <FlexItem>
                    <Button variant="secondary" onClick={handleCopy}>
                      {copied ? strings.common.copied : strings.common.copyAsMarkdown}
                    </Button>
                  </FlexItem>
                </Flex>
              </FlexItem>
            )}
          </Flex>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem className="spk-no-print">
              {!setupExpanded && loadedTracks.length > 0 ? (
                <Card isCompact>
                  <CardBody>
                    <Flex
                      justifyContent={{ default: 'justifyContentSpaceBetween' }}
                      alignItems={{ default: 'alignItemsCenter' }}
                      flexWrap={{ default: 'wrap' }}
                      spaceItems={{ default: 'spaceItemsSm' }}
                    >
                      <FlexItem>
                        <LabelGroup numLabels={10}>
                          <Label color="blue" isCompact>
                            {segObj?.name ?? strings.search.allSegments}
                          </Label>
                          {filters.audiences.map((aid) => (
                            <Label key={aid} color="teal" isCompact>
                              {audienceMap.get(aid)?.name ?? aid}
                            </Label>
                          ))}
                          {loadedTracks.map((lt) => (
                            <Label key={lt.id} variant="outline" isCompact>
                              {lt.name}
                            </Label>
                          ))}
                        </LabelGroup>
                      </FlexItem>
                      <FlexItem>
                        <Button size="sm" variant="secondary" onClick={() => setSetupExpanded(true)}>
                          Edit setup
                        </Button>
                      </FlexItem>
                    </Flex>
                  </CardBody>
                </Card>
              ) : (
                <Card>
                  <CardBody>
                    <Stack hasGutter>
                      {loadedTracks.length > 0 && (
                        <StackItem>
                          <Alert
                            isInline
                            variant="success"
                            title={`Battlecard ready below for ${loadedTracks.map((lt) => lt.name).join(', ')}`}
                            actionLinks={
                              <Button
                                variant="link"
                                isInline
                                onClick={() => setSetupExpanded(false)}
                              >
                                Focus on battlecard (hide setup) ↓
                              </Button>
                            }
                          />
                        </StackItem>
                      )}
                    <StackItem>
                      <Title headingLevel="h2" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                        {strings.prepBuilder.step1}
                      </Title>
                      <LabelGroup numLabels={10}>
                        {catalog.segments.map((s) => {
                          const isSelected = (!effSeg && s.id === 'cross-industry') || effSeg === s.id;
                          return (
                            <Label
                              key={s.id}
                              color={isSelected ? 'blue' : 'grey'}
                              onClick={() => setSegment(s.id === 'cross-industry' ? '' : s.id)}
                            >
                              {s.name}
                            </Label>
                          );
                        })}
                      </LabelGroup>
                    </StackItem>

                    <StackItem>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                        style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="lg">
                            {strings.prepBuilder.step2}
                          </Title>
                        </FlexItem>
                        <FlexItem>
                          <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.executive.map((a) => a.id))}>
                                {strings.enums.audienceGroup.executive}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.manager.map((a) => a.id))}>
                                {strings.enums.audienceGroup.manager}
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button size="sm" variant="tertiary" onClick={() => applyPreset(audiencesByGroup.practitioner.map((a) => a.id))}>
                                {strings.enums.audienceGroup.practitioner}
                              </Button>
                            </FlexItem>
                            {filters.audiences.length > 0 && (
                              <FlexItem>
                                <Button size="sm" variant="link" onClick={() => setAudiences([])}>
                                  {strings.trackTabs.clearAudience}
                                </Button>
                              </FlexItem>
                            )}
                          </Flex>
                        </FlexItem>
                      </Flex>
                      <div className="spk-role-groups">
                        {(['executive', 'manager', 'practitioner'] as const).map((grp) => (
                          <div key={grp} className="spk-role-row">
                            <span className="spk-role-row-label">{strings.enums.audienceGroup[grp]}</span>
                            {audiencesByGroup[grp].map((aud) => {
                              const selected = filters.audiences.includes(aud.id);
                              return (
                                <Tooltip key={aud.id} content={`${strings.trackPage.caresAbout}: ${aud.cares_about.join(' · ')}`}>
                                  <Button
                                    id={`prep-aud-${aud.id}`}
                                    size="sm"
                                    variant={selected ? 'primary' : 'secondary'}
                                    aria-pressed={selected}
                                    onClick={() => toggleAudience(aud.id)}
                                  >
                                    {aud.name}
                                  </Button>
                                </Tooltip>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </StackItem>

                    <StackItem>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="lg">
                            {strings.prepBuilder.step3}
                          </Title>
                        </FlexItem>
                        <FlexItem>
                          <Label color="blue" isCompact>
                            {selectedTracks.length} / 3 {strings.prepBuilder.selectedCount}
                          </Label>
                        </FlexItem>
                      </Flex>
                      <Gallery hasGutter minWidths={{ default: '260px' }}>
                        {catalog.tracks.map((t) => {
                          const checked = selectedTracks.includes(t.id);
                          const featured = effSeg && t.featured_for?.includes(effSeg);
                          return (
                            <GalleryItem key={t.id}>
                              <Card isCompact className={checked ? 'spk-segment-selected' : undefined}>
                                <CardHeader>
                                  <Checkbox
                                    id={`prep-track-${t.id}`}
                                    label={`${t.name} (${t.question_count})`}
                                    isChecked={checked}
                                    onChange={() => toggleTrack(t.id)}
                                  />
                                </CardHeader>
                                <CardBody>
                                  <small>&ldquo;{t.quote}&rdquo;</small>
                                  {featured && (
                                    <div style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                                      <Label color="blue" isCompact>
                                        {strings.tracks.featuredBadge}
                                      </Label>
                                    </div>
                                  )}
                                </CardBody>
                              </Card>
                            </GalleryItem>
                          );
                        })}
                      </Gallery>
                    </StackItem>
                  </Stack>
                </CardBody>
              </Card>
              )}
            </StackItem>

            {selectedTracks.length === 0 && (
              <StackItem>
                <Alert isInline variant="info" title={strings.prepBuilder.emptyTracksNote} />
              </StackItem>
            )}

            {loading && (
              <StackItem>
                <Spinner aria-label={strings.loading} />
              </StackItem>
            )}

            {loadedTracks.length > 0 && stackProducts.length > 1 && (
              <StackItem className="spk-no-print">
                <Card isCompact>
                  <CardBody>
                    <Flex
                      justifyContent={{ default: 'justifyContentSpaceBetween' }}
                      alignItems={{ default: 'alignItemsCenter' }}
                      flexWrap={{ default: 'wrap' }}
                      spaceItems={{ default: 'spaceItemsSm' }}
                      style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                    >
                      <FlexItem>
                        <strong>{strings.trackPage.customerStack.label}:</strong>
                      </FlexItem>
                      <FlexItem>
                        <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                          <FlexItem>
                            <Button
                              size="sm"
                              variant={effectiveExcludedProducts.size === 0 ? 'primary' : 'secondary'}
                              onClick={() => setExcludedProducts(new Set())}
                            >
                              {strings.trackPage.customerStack.allStack}
                            </Button>
                          </FlexItem>
                          {stackProducts.some((p) => p.tier === 'add-on-product') && (
                            <FlexItem>
                              <Button
                                size="sm"
                                variant={
                                  effectiveExcludedProducts.size > 0 &&
                                  stackProducts
                                    .filter((p) => p.tier === 'add-on-product' || p.tier === 'partner-ecosystem')
                                    .every((p) => effectiveExcludedProducts.has(p.id)) &&
                                  stackProducts
                                    .filter((p) => p.tier === 'core-platform' || p.tier === 'included-operator')
                                    .every((p) => !effectiveExcludedProducts.has(p.id))
                                    ? 'primary'
                                    : 'secondary'
                                }
                                onClick={() =>
                                  setExcludedProducts(
                                    new Set(
                                      stackProducts
                                        .filter((p) => p.tier === 'add-on-product' || p.tier === 'partner-ecosystem')
                                        .map((p) => p.id),
                                    ),
                                  )
                                }
                              >
                                {strings.trackPage.customerStack.includedOnly}
                              </Button>
                            </FlexItem>
                          )}
                        </Flex>
                      </FlexItem>
                    </Flex>
                    <LabelGroup numLabels={24}>
                      {stackProducts.map((p) => {
                        const ex = effectiveExcludedProducts.has(p.id);
                        const color = ex
                          ? 'grey'
                          : p.tier === 'core-platform'
                            ? 'blue'
                            : p.tier === 'included-operator'
                              ? 'green'
                              : 'orange';
                        return (
                          <Label
                            key={p.id}
                            isCompact
                            color={color}
                            variant={ex ? 'outline' : 'filled'}
                            onClick={() => toggleExcludedProduct(p.id)}
                          >
                            {ex ? `✕ ${p.short}` : `✓ ${p.short}`}
                          </Label>
                        );
                      })}
                    </LabelGroup>
                  </CardBody>
                </Card>
              </StackItem>
            )}

            {loadedTracks.map((t) => {
              const brief = buildTrackBrief(t);
              return (
                <StackItem key={t.id}>
                  <Card className="spk-hero-card">
                    <CardTitle>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                        spaceItems={{ default: 'spaceItemsSm' }}
                      >
                        <FlexItem>
                          <Title headingLevel="h2" size="2xl">
                            <Link to={buildHref(`/track/${t.id}`)}>{t.name}</Link>
                          </Title>
                          <small>&ldquo;{t.quote}&rdquo;</small>
                        </FlexItem>
                        <FlexItem className="spk-no-print">
                          <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                            <FlexItem>
                              <Button
                                size="sm"
                                variant="secondary"
                                component={(props) => <Link {...props} to={buildHref(`/track/${t.id}`)} />}
                              >
                                {strings.common.openFullAnswer} →
                              </Button>
                            </FlexItem>
                            <FlexItem>
                              <Button
                                size="sm"
                                variant="link"
                                component={(props) => <Link {...props} to={buildHref(`/prep/${t.id}`)} />}
                              >
                                {strings.prepSheet.heading} →
                              </Button>
                            </FlexItem>
                          </Flex>
                        </FlexItem>
                      </Flex>
                    </CardTitle>
                    <CardBody>
                      <Stack hasGutter>
                        {/* 1. Industry angle & Applicable regulations */}
                        {( (effSeg && t.segment_notes?.[effSeg]) || brief.regulations.length > 0 ) && (
                          <StackItem>
                            <Alert
                              isInline
                              variant="custom"
                              title={segObj ? `${segObj.name} · ${strings.trackPage.segmentRegulations}` : strings.trackPage.segmentRegulations}
                            >
                              <Stack hasGutter>
                                {effSeg && t.segment_notes?.[effSeg] && (
                                  <StackItem>
                                    <MarkdownText text={t.segment_notes[effSeg]} />
                                  </StackItem>
                                )}
                                {brief.regulations.length > 0 && (
                                  <StackItem>
                                    <LabelGroup numLabels={12}>
                                      {brief.regulations.map((r) => (
                                        <Label
                                          key={r.id}
                                          isCompact
                                          color="blue"
                                          onClick={() => navigate(buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`))}
                                        >
                                          {r.region.toUpperCase()} · {r.aliases?.[0] ?? r.name}
                                        </Label>
                                      ))}
                                    </LabelGroup>
                                  </StackItem>
                                )}
                              </Stack>
                            </Alert>
                          </StackItem>
                        )}

                        {/* 2. Executive 30s Story + Plain-English Primer */}
                        {t.story && (
                          <StackItem>
                            <div className="spk-callout">
                              <Title headingLevel="h3" size="md" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                {strings.prepSheet.storyHeading}: {t.story.headline}
                              </Title>
                              <List isPlain>
                                <ListItem>
                                  <strong>{strings.prepSheet.storyToday}:</strong> {t.story.today}
                                </ListItem>
                                <ListItem>
                                  <strong>{strings.prepSheet.storyIfNothingChanges}:</strong> {t.story.if_nothing_changes}
                                </ListItem>
                                <ListItem>
                                  <strong>{strings.prepSheet.storyAfter}:</strong> {t.story.after}
                                </ListItem>
                              </List>
                            </div>
                          </StackItem>
                        )}

                        {t.primer && (
                          <StackItem>
                            <div className="spk-analogy-box">
                              <Title headingLevel="h3" size="md" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                {strings.trackPage.primerHeading}
                              </Title>
                              <MarkdownText text={t.primer} />
                            </div>
                          </StackItem>
                        )}

                        {/* 3. 4-Layer Use-Case-First Solution Breakdown */}
                        {Object.keys(brief.layers).length > 0 && (
                          <StackItem>
                            <SolutionLayersCard layers={brief.layers} />
                          </StackItem>
                        )}

                        {/* 4. Audience-Tailored Framing & Executive Outcomes (when roles selected!) */}
                        {brief.selectedAuds.length > 0 && (
                          <StackItem>
                            <Card isCompact>
                              <CardTitle>
                                {strings.prepSheet.audienceFramingHeading}: {brief.selectedAuds.map((a) => a.name).join(', ')}
                              </CardTitle>
                              <CardBody>
                                <Stack hasGutter>
                                  <StackItem>
                                    <List isPlain>
                                      {brief.selectedAuds.map((a) => (
                                        <ListItem key={a.id}>
                                          <strong>{a.name}</strong> ({strings.trackPage.caresAbout.toLowerCase()}): {a.cares_about.join(' · ')}
                                        </ListItem>
                                      ))}
                                    </List>
                                  </StackItem>
                                  {brief.hasExecOrMgr && brief.outcomes.length > 0 && (
                                    <StackItem>
                                      <DescriptionList isCompact isHorizontal>
                                        {brief.outcomes.slice(0, 4).map((o) => (
                                          <DescriptionListGroup key={o.capName}>
                                            <DescriptionListTerm>{o.capName}</DescriptionListTerm>
                                            <DescriptionListDescription>
                                              <strong>{strings.trackPage.outcomes.risk}:</strong> {o.risk} ·{' '}
                                              <strong>{strings.trackPage.outcomes.metric}:</strong> {o.metric} ·{' '}
                                              <strong>{strings.trackPage.outcomes.money}:</strong> {o.money}
                                            </DescriptionListDescription>
                                          </DescriptionListGroup>
                                        ))}
                                      </DescriptionList>
                                    </StackItem>
                                  )}
                                </Stack>
                              </CardBody>
                            </Card>
                          </StackItem>
                        )}

                        {/* 5. Discovery Questions */}
                        {t.discovery && t.discovery.length > 0 && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.trackPage.discoveryHeading} ({t.discovery.length})
                            </Title>
                            <List>
                              {t.discovery.map((d, i) => (
                                <ListItem key={i}>
                                  <strong>{d.ask}</strong> — <em>{strings.trackPage.discoveryListenFor}:</em> {d.listen_for}
                                </ListItem>
                              ))}
                            </List>
                          </StackItem>
                        )}

                        {/* 6. Objections & Crisp Replies */}
                        {brief.objections.length > 0 && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.trackPage.objectionsHeading} ({brief.objections.length})
                            </Title>
                            <Stack hasGutter>
                              {brief.objections.map((o, i) => (
                                <StackItem key={i}>
                                  <Card isCompact>
                                    <CardBody>
                                      <div>
                                        <strong>&ldquo;{o.they_say}&rdquo;</strong>
                                      </div>
                                      <div style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                                        <strong>{strings.trackPage.objectionsReply}:</strong> {o.reply}
                                      </div>
                                    </CardBody>
                                  </Card>
                                </StackItem>
                              ))}
                            </Stack>
                          </StackItem>
                        )}

                        {/* 7. Full Customer Q&A Cheat Sheet (filtered live by Customer Stack!) */}
                        {(() => {
                          const activeQuestions = brief.questions.filter(
                            (q) => q.features.length === 0 || q.features.some((f) => !effectiveExcludedProducts.has(f.product)),
                          );
                          const activeFeaturesList = brief.features.filter((f) => !effectiveExcludedProducts.has(f.product));
                          return (
                            <>
                              <StackItem>
                                <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                  {strings.prepSheet.questionsHeading} ({activeQuestions.length}
                                  {activeQuestions.length !== brief.questions.length ? ` / ${brief.questions.length}` : ''})
                                </Title>
                                <Stack hasGutter>
                                  {activeQuestions.map((q) => {
                                    const audOverride = filters.audiences.find((aid) => q.audiences?.[aid]);
                                    return (
                                      <StackItem key={q.id}>
                                        <Card isCompact>
                                          <CardTitle>
                                            <Link to={buildHref(`/track/${t.id}`, { q: q.slug })}>{q.text}</Link>
                                          </CardTitle>
                                          <CardBody>
                                            <Stack hasGutter>
                                              {q.say_it_like_this && (
                                                <StackItem>
                                                  <div className="spk-callout">
                                                    <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                                  </div>
                                                </StackItem>
                                              )}
                                              <StackItem>
                                                <MarkdownText text={q.answer} />
                                              </StackItem>
                                              {audOverride && q.audiences?.[audOverride] && (
                                                <StackItem>
                                                  <Alert
                                                    isInline
                                                    variant="info"
                                                    title={audienceMap.get(audOverride)?.name ?? audOverride}
                                                  >
                                                    {q.audiences[audOverride]}
                                                  </Alert>
                                                </StackItem>
                                              )}
                                              {q.features.length > 0 && (
                                                <StackItem>
                                                  <ProductBreakdown features={q.features} excludedProducts={effectiveExcludedProducts} />
                                                </StackItem>
                                              )}
                                            </Stack>
                                          </CardBody>
                                        </Card>
                                      </StackItem>
                                    );
                                  })}
                                </Stack>
                              </StackItem>

                              {/* 8. Key Red Hat Features & Maturity (filtered live by Customer Stack!) */}
                              {activeFeaturesList.length > 0 && (
                                <StackItem>
                                  <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                    {strings.portfolioPage.heading} ({activeFeaturesList.length} {strings.portfolioPage.featuresSuffix})
                                  </Title>
                                  <List>
                                    {activeFeaturesList.map((f) => (
                                      <ListItem key={f.id}>
                                        <Link to={buildHref(`/product/${f.product}`)}>
                                          <strong>{f.product_short}</strong>
                                        </Link>{' '}
                                        — {f.name}: {f.summary}{' '}
                                        <MaturityLabel maturityKey={f.maturity} />
                                      </ListItem>
                                    ))}
                                  </List>
                                </StackItem>
                              )}
                            </>
                          );
                        })()}

                        {/* 9. What to Show & Prove (Demos & Hands-on Labs) */}
                        {(brief.demos.length > 0 || brief.labs.length > 0) && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.prepSheet.whatToShowHeading}
                            </Title>
                            <List>
                              {brief.demos.map((d) => (
                                <ListItem key={d.id}>
                                  <Link to={buildHref(`/demo/${d.id}`)}>
                                    <strong>{d.title}</strong>
                                  </Link>
                                  {d.minutes ? ` (${d.minutes} ${strings.common.minutesShort})` : ''} — {d.proof}
                                </ListItem>
                              ))}
                              {brief.labs.map((l) => (
                                <ListItem key={l.key}>
                                  <Link to={buildHref(`/lab/${l.key}`)}>
                                    <strong>{strings.labsPage.heading}: {l.title}</strong>
                                  </Link>{' '}
                                  <Label isCompact color="blue">
                                    {strings.enums.level[l.level]}
                                  </Label>
                                </ListItem>
                              ))}
                            </List>
                          </StackItem>
                        )}

                        {/* 10. Compliance Controls Mapped */}
                        {brief.controls.length > 0 && (
                          <StackItem>
                            <Title headingLevel="h3" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              {strings.prepSheet.frameworksHeading} ({brief.controls.length})
                            </Title>
                            <LabelGroup numLabels={12}>
                              {brief.controls.slice(0, 12).map((c) => (
                                <Label
                                  key={c.id}
                                  isCompact
                                  variant="outline"
                                  onClick={() => navigate(buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`))}
                                >
                                  {c.framework_name} {c.key}
                                </Label>
                              ))}
                            </LabelGroup>
                          </StackItem>
                        )}

                        {/* 11. Honest Boundaries & Gaps */}
                        {brief.gaps.length > 0 && (
                          <StackItem>
                            <Alert isInline variant="warning" title={strings.prepSheet.sayItHonestlyHeading}>
                              <List>
                                {brief.gaps.map((g) => (
                                  <ListItem key={g.id}>
                                    <strong>{g.name}:</strong> {g.statement}
                                    {g.mitigation && <span> ({g.mitigation})</span>}
                                  </ListItem>
                                ))}
                              </List>
                            </Alert>
                          </StackItem>
                        )}
                      </Stack>
                    </CardBody>
                  </Card>
                </StackItem>
              );
            })}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
