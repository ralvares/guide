import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  EmptyState,
  EmptyStateBody,
  ExpandableSection,
  Flex,
  FlexItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  PageSection,
  SearchInput,
  Sidebar,
  SidebarContent,
  SidebarPanel,
  Spinner,
  Stack,
  StackItem,
  Tab,
  Tabs,
  TabTitleText,
  Title,
  Tooltip,
} from '@patternfly/react-core';
import { CheckCircleIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { DemoViewer } from '../components/DemoViewer';
import { MarkdownText } from '../components/MarkdownText';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { ProductBreakdown, type ModularFeature } from '../components/ProductBreakdown';
import { SolutionLayersCard, type SolutionLayers } from '../components/SolutionLayersCard';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import { useReadiness } from '../lib/readiness';
import {
  computeExcludedProductSet,
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  isAddonTier,
  isCapabilityAllowedForStack,
  isDemoAllowedForStack,
  isEffectiveSegment,
  isLabAllowedForStack,
  isResourceAllowedForStack,
  resolveAudienceBlocks,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function TrackPage() {
  const { trackId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    catalog,
    filters,
    setAudiences,
    toggleAudience,
    setStackAll,
    setStackIncludedOnly,
    toggleExcludedProduct: toggleCtxExcludedProduct,
    buildHref,
  } = useApp();
  const { learnedTracks, toggleTrackLearned } = useReadiness();

  const [track, setTrack] = useState<BuiltTrackPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [qaFilter, setQaFilter] = useState<string>('');
  const [showAllRoles, setShowAllRoles] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showDetailsByQ, setShowDetailsByQ] = useState<Record<string, boolean>>({});
  const [showDemosByQ, setShowDemosByQ] = useState<Record<string, boolean>>({});
  const [showComplianceByQ, setShowComplianceByQ] = useState<Record<string, boolean>>({});
  const [showExcludedQuestions, setShowExcludedQuestions] = useState(false);

  const expandedSlug = searchParams.get('q') ?? '';
  const [mainTab, setMainTab] = useState<number>(() => (expandedSlug ? 2 : 0));

  useEffect(() => {
    if (expandedSlug) setMainTab(2);
  }, [expandedSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setQaFilter('');
    setDifficultyFilter('');
    setShowFilters(false);
    setShowDetailsByQ({});
    setShowDemosByQ({});
    setShowComplianceByQ({});
    setShowExcludedQuestions(false);
    setShowAllRoles(false);
    setMainTab(searchParams.get('q') ? 2 : 0);
    loadTrackPage(trackId)
      .then((data) => {
        if (active) {
          setTrack(data);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId]);

  const audienceMap = useMemo(
    () => new Map((catalog?.audiences ?? []).map((a) => [a.id, a])),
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

  const effectiveSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effectiveSeg ? catalog.segments.find((s) => s.id === effectiveSeg) : undefined;
  const visibleQuestions = filterQuestionsForSegment(track.questions, effectiveSeg);

  // Collect all unique products and features across this track
  const trackProductsMap = new Map<string, StackProductMeta>();
  const trackFeatureMap = new Map<string, ModularFeature>();
  const capProductsMap = new Map<string, string[]>();
  const labProductsMap = new Map<string, string[]>();
  for (const q of visibleQuestions) {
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
      if (!trackFeatureMap.has(f.id)) {
        trackFeatureMap.set(f.id, f as ModularFeature);
      }
    }
    for (const cd of q.capability_details) {
      const cProds = [...new Set((cd.features ?? []).map((fid) => fid.split('/')[0]))];
      capProductsMap.set(cd.id, cProds);
      for (const lk of cd.labs ?? []) {
        const prev = labProductsMap.get(lk) ?? [];
        labProductsMap.set(lk, [...new Set([...prev, ...cProds])]);
      }
    }
  }
  const tierRank: Record<string, number> = {
    'core-platform': 0,
    'included-operator': 1,
    'add-on-product': 2,
    'partner-ecosystem': 3,
  };
  const trackProducts = [...trackProductsMap.values()].sort(
    (a, b) => (tierRank[a.tier] ?? 9) - (tierRank[b.tier] ?? 9) || a.short.localeCompare(b.short),
  );
  const allTrackFeatures = [...trackFeatureMap.values()];
  const addonProductIds = trackProducts
    .filter((p) => isAddonTier(p.tier))
    .map((p) => p.id);
  const excludedProducts = computeExcludedProductSet(
    trackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const isIncludedOnly =
    filters.stackMode === 'included-only' && filters.excludedProducts.length === 0;

  const toggleExcludedProduct = (prodId: string) => {
    toggleCtxExcludedProduct(prodId, trackProducts);
  };
  const setIncludedOnlyStack = () => {
    setStackIncludedOnly();
  };

  const keywordMatchedQuestions = visibleQuestions.filter((q) => {
    if (difficultyFilter && (q.difficulty ?? 'basic') !== difficultyFilter) return false;
    const kw = qaFilter.trim().toLowerCase();
    if (!kw) return true;
    return (
      q.text.toLowerCase().includes(kw) ||
      q.answer.toLowerCase().includes(kw) ||
      (q.say_it_like_this ?? '').toLowerCase().includes(kw) ||
      (q.variants ?? []).some((v) => v.toLowerCase().includes(kw))
    );
  });
  const stackActiveTrackQuestions = visibleQuestions.filter(
    (q) => q.features.length === 0 || q.features.some((f) => !excludedProducts.has(f.product)),
  );
  const matchingStackQuestions = keywordMatchedQuestions.filter(
    (q) => q.features.length === 0 || q.features.some((f) => !excludedProducts.has(f.product)),
  );
  const excludedOnlyQuestions = keywordMatchedQuestions.filter(
    (q) => q.features.length > 0 && q.features.every((f) => excludedProducts.has(f.product)),
  );
  const deepLinkedExcludedQuestion = expandedSlug
    ? excludedOnlyQuestions.find((q) => q.slug === expandedSlug)
    : undefined;
  const displayedStackQuestions = deepLinkedExcludedQuestion
    ? [deepLinkedExcludedQuestion, ...matchingStackQuestions]
    : matchingStackQuestions;
  const remainingExcludedQuestions = deepLinkedExcludedQuestion
    ? excludedOnlyQuestions.filter((q) => q.slug !== deepLinkedExcludedQuestion.slug)
    : excludedOnlyQuestions;
  const questionById = new Map(track.questions.map((q) => [q.id, q]));
  const questionBySlug = new Map(track.questions.map((q) => [q.slug, q]));
  const applicableRegulations = filterRegulations(track.regulations, effectiveSeg, filters.region);
  const trackSegmentNote = effectiveSeg ? track.segment_notes?.[effectiveSeg] : undefined;
  const isTrackReady = learnedTracks.includes(track.id);
  const goDeeperLabs = filterLabsForAudiences(track.labs, filters.audiences).filter((l) =>
    isLabAllowedForStack(l, labProductsMap, excludedProducts, trackProducts),
  );
  const allAddonsExcluded =
    addonProductIds.length > 0 && addonProductIds.every((id) => excludedProducts.has(id));
  const stackResources = track.resources.filter((r) =>
    isResourceAllowedForStack(
      r,
      excludedProducts,
      trackProducts,
      filters.stackMode === 'included-only' || allAddonsExcluded ? 'included-only' : 'all',
      filters.excludedProducts,
    ),
  );

  const allDemosMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
  for (const q of stackActiveTrackQuestions) {
    for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
      if (!allDemosMap.has(d.id) && isDemoAllowedForStack(d, capProductsMap, excludedProducts, trackProducts)) {
        allDemosMap.set(d.id, d);
      }
    }
  }
  const allTrackDemos = [...allDemosMap.values()];

  const activeAdvancedFilterCount =
    (difficultyFilter ? 1 : 0) +
    (filters.stackMode === 'included-only'
      ? Math.max(excludedProducts.size, 1)
      : Math.max(excludedProducts.size, filters.excludedProducts.length));
  const capHasActiveAddon = (capId: string) => {
    const prods = capProductsMap.get(capId) ?? [];
    const addons = prods.filter((pid) => isAddonTier(trackProductsMap.get(pid)?.tier));
    return addons.length > 0 && addons.some((pid) => !excludedProducts.has(pid));
  };
  const capHasActivePlatform = (capId: string) => {
    const prods = capProductsMap.get(capId) ?? [];
    const plats = prods.filter((pid) => !isAddonTier(trackProductsMap.get(pid)?.tier));
    if (plats.length > 0) return plats.some((pid) => !excludedProducts.has(pid));
    const coreProds = trackProducts.filter((p) => p.tier === 'core-platform');
    return coreProds.length === 0 || coreProds.some((p) => !excludedProducts.has(p.id));
  };

  const trackLayers: SolutionLayers = {};
  const layerCollectors: Record<keyof SolutionLayers, Set<string>> = {
    process: new Set(),
    architecture: new Set(),
    platform: new Set(),
    products: new Set(),
    partners: new Set(),
  };
  for (const q of stackActiveTrackQuestions) {
    for (const cap of q.capability_details) {
      if (!isCapabilityAllowedForStack(cap.id, capProductsMap, excludedProducts)) continue;
      const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
      if (!sl) continue;
      for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
        if (k === 'products' && !capHasActiveAddon(cap.id)) continue;
        if (k === 'platform' && !capHasActivePlatform(cap.id)) continue;
        if (sl[k] && layerCollectors[k].size < 2) layerCollectors[k].add(sl[k]!);
      }
    }
  }
  for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
    if (layerCollectors[k].size > 0) trackLayers[k] = [...layerCollectors[k]].join(' ');
  }

  const toggleQuestion = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (expandedSlug === slug) next.delete('q');
    else next.set('q', slug);
    setSearchParams(next, { replace: true });
  };

  const allGapsMap = new Map<string, BuiltTrackPage['gaps'][number]>();
  for (const g of track.gaps) allGapsMap.set(g.id, g);
  for (const q of stackActiveTrackQuestions) for (const g of q.gaps) allGapsMap.set(g.id, g);
  const allGaps = [...allGapsMap.values()];

  const orderedTracks = [...catalog.tracks].sort((a, b) => a.order - b.order);
  const currentTrackIdx = orderedTracks.findIndex((t) => t.id === track.id);
  const prevTrack = currentTrackIdx > 0 ? orderedTracks[currentTrackIdx - 1] : undefined;
  const nextTrack =
    currentTrackIdx >= 0 && currentTrackIdx < orderedTracks.length - 1
      ? orderedTracks[currentTrackIdx + 1]
      : undefined;

  const groupRank: Record<string, number> = { executive: 0, manager: 1, practitioner: 2 };
  const orderedAudiences = [...catalog.audiences].sort(
    (a, b) => (groupRank[a.group] ?? 9) - (groupRank[b.group] ?? 9) || a.name.localeCompare(b.name),
  );
  const visibleAudiences = showAllRoles ? orderedAudiences : orderedAudiences.slice(0, 5);

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/tracks" parentLabel={strings.nav.tracks} currentLabel={track.name} />
            </StackItem>

            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexStart' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h1" size="2xl">
                    {track.name}
                  </Title>
                  <Content>
                    <p className="spk-track-quote">&ldquo;{track.quote}&rdquo;</p>
                  </Content>
                  <NodeMetaBar
                    key={track.file}
                    file={track.file}
                    status={track.status}
                    reviewed={track.reviewed}
                    stale={track.stale}
                  />
                </FlexItem>
                <FlexItem className="spk-no-print">
                  <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                    <FlexItem>
                      <Button
                        id="btn-mark-track-ready"
                        variant={isTrackReady ? 'primary' : 'secondary'}
                        icon={<CheckCircleIcon />}
                        onClick={() => toggleTrackLearned(track.id)}
                      >
                        {isTrackReady ? strings.common.markedReady : strings.common.markReady}
                      </Button>
                    </FlexItem>
                    <FlexItem>
                      <Button
                        variant="secondary"
                        component={(props) => <Link {...props} to={buildHref(`/prep/${track.id}`)} />}
                      >
                        {strings.trackPage.buildPrepSheet}
                      </Button>
                    </FlexItem>
                  </Flex>
                </FlexItem>
              </Flex>
            </StackItem>

            {segObj && (
              <StackItem>
                <div className="spk-callout">
                  <Stack hasGutter>
                    <StackItem>
                      <strong>{segObj.name}</strong>
                      {trackSegmentNote && (
                        <div className="spk-prose" style={{ marginTop: '4px' }}>
                          <MarkdownText text={trackSegmentNote} />
                        </div>
                      )}
                    </StackItem>
                    {applicableRegulations.length > 0 && (
                      <StackItem>
                        <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                          <strong>{strings.trackPage.segmentRegulations}:</strong>{' '}
                          {applicableRegulations.map((r, idx) => (
                            <span key={r.id}>
                              {idx > 0 ? ' · ' : ''}
                              <Link to={buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`)}>
                                {r.aliases?.[0] ?? r.name}
                              </Link>
                            </span>
                          ))}
                        </div>
                      </StackItem>
                    )}
                  </Stack>
                </div>
              </StackItem>
            )}

            <StackItem>
              <Tabs
                activeKey={mainTab}
                onSelect={(_e, k) => setMainTab(Number(k))}
                aria-label={track.name}
              >
                <Tab
                  eventKey={0}
                  tabContentId="track-workspace-panel-0"
                  title={<TabTitleText>{strings.trackTabs.learn}</TabTitleText>}
                />
                <Tab
                  eventKey={2}
                  tabContentId="track-workspace-panel-2"
                  title={
                    <TabTitleText>
                      {strings.trackTabs.qa} ({displayedStackQuestions.length})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={1}
                  tabContentId="track-workspace-panel-1"
                  title={
                    <TabTitleText>
                      {strings.trackTabs.pitch} ({(track.objections?.length ?? 0) + (track.discovery?.length ?? 0)})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={3}
                  tabContentId="track-workspace-panel-3"
                  title={
                    <TabTitleText>
                      {strings.trackTabs.show} ({allTrackDemos.length + goDeeperLabs.length})
                    </TabTitleText>
                  }
                />
              </Tabs>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Sidebar hasGutter isPanelRight>
            <SidebarContent>
              {/* TAB 0: 1. Learn the basics — Fluid learning arc: Why/Pain/Risk -> Concept -> 4-Layer Approach -> Portfolio (last) */}
              <div id="track-workspace-panel-0" role="tabpanel" hidden={mainTab !== 0}>
                {mainTab === 0 && (() => {
                  let ch = 0;
                  const whyCh = track.story ? ++ch : 0;
                  const conceptCh = ++ch;
                  const layersCh = Object.keys(trackLayers).length > 0 ? ++ch : 0;
                  const portfolioCh = allTrackFeatures.length > 0 ? ++ch : 0;
                  return (
                  <Stack hasGutter>
                    {/* Chapter 1: Why this matters — The pain & risk FIRST */}
                    {track.story && (
                      <StackItem>
                        <div className="spk-why-box">
                          <div className="spk-step-label">
                            {strings.trackPage.whyChapterLabel.replace(/^\d+\s*·/, `${whyCh} ·`)}
                          </div>
                          <p className="spk-prose" style={{ margin: '0 0 var(--pf-t--global--spacer--sm) 0', fontSize: 'var(--pf-t--global--font--size--md)' }}>
                            <strong>{track.story.headline}</strong>
                          </p>
                          <DescriptionList isCompact orientation={{ md: 'horizontal' }} horizontalTermWidthModifier={{ md: '20ch' }}>
                            <DescriptionListGroup>
                              <DescriptionListTerm>{strings.prepSheet.storyToday}</DescriptionListTerm>
                              <DescriptionListDescription>
                                <span className="spk-prose">{track.story.today}</span>
                              </DescriptionListDescription>
                            </DescriptionListGroup>
                            <DescriptionListGroup>
                              <DescriptionListTerm>{strings.prepSheet.storyIfNothingChanges}</DescriptionListTerm>
                              <DescriptionListDescription>
                                <span className="spk-prose">{track.story.if_nothing_changes}</span>
                              </DescriptionListDescription>
                            </DescriptionListGroup>
                          </DescriptionList>
                        </div>
                      </StackItem>
                    )}

                    {/* Chapter 2: Understand the concept in plain English (zero product jargon) */}
                    <StackItem>
                      <Card>
                        <CardBody>
                          <Stack hasGutter>
                            <StackItem>
                              <div className="spk-step-label">
                                {strings.trackPage.conceptChapterLabel.replace(/^\d+\s*·/, `${conceptCh} ·`)} · {track.primer_minutes} {strings.common.readTimeSuffix}
                              </div>
                              <div className="spk-prose">
                                <MarkdownText text={track.primer} />
                              </div>
                            </StackItem>
                            {track.story?.after && (
                              <StackItem>
                                <div className="spk-callout spk-prose">
                                  <strong>{strings.prepSheet.storyAfter}:</strong> {track.story.after}
                                </div>
                              </StackItem>
                            )}
                          </Stack>
                        </CardBody>
                      </Card>
                    </StackItem>

                    {/* Chapter 3: How to solve it step-by-step (4-layer approach) */}
                    {Object.keys(trackLayers).length > 0 && (
                      <StackItem>
                        <div className="spk-step-label">
                          {strings.trackPage.layersChapterLabel.replace(/^\d+\s*·/, `${layersCh} ·`)}
                        </div>
                        <SolutionLayersCard layers={trackLayers} compact={false} />
                      </StackItem>
                    )}

                    {/* Chapter 4: How Red Hat helps (Technology LAST — plain English) */}
                    {allTrackFeatures.length > 0 && (
                      <StackItem>
                        <div className="spk-step-label">
                          {strings.trackPage.portfolioChapterLabel.replace(/^\d+\s*·/, `${portfolioCh} ·`)}
                        </div>
                        <Card>
                          <CardBody>
                            <Stack hasGutter>
                              <StackItem>
                                <p className="spk-prose" style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                  {strings.trackPage.focusStackSubtitle}
                                </p>
                              </StackItem>
                              <StackItem>
                                <ProductBreakdown
                                  key={track.id}
                                  features={allTrackFeatures}
                                  excludedProducts={excludedProducts}
                                  heading={strings.trackPage.focusStackHeading}
                                  headingLevel="h2"
                                  compactOverview
                                />
                              </StackItem>
                            </Stack>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {allGaps.length > 0 && (
                      <StackItem>
                        <Card isCompact>
                          <CardTitle>{strings.trackPage.gapsHeading}</CardTitle>
                          <CardBody>
                            <div className="spk-flat-list">
                              {allGaps.map((g) => (
                                <div key={g.id} className="spk-product-entry spk-prose">
                                  <strong>{g.name}:</strong> {g.statement}
                                  {g.mitigation && (
                                    <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                      <strong>{strings.blocks.mitigation}:</strong> {g.mitigation}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {/* Fluid learning progression bar */}
                    <StackItem>
                      <div className="spk-learn-nav spk-no-print">
                        <div>
                          {prevTrack && (
                            <Button
                              variant="link"
                              isInline
                              component={(props) => <Link {...props} to={buildHref(`/track/${prevTrack.id}`)} />}
                            >
                              ← {strings.trackPage.previousTrack}: {prevTrack.name}
                            </Button>
                          )}
                        </div>
                        <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                          <FlexItem>
                            <Button variant="primary" onClick={() => setMainTab(2)}>
                              {strings.trackTabs.qa} ({displayedStackQuestions.length}) →
                            </Button>
                          </FlexItem>
                          <FlexItem>
                            <Button variant="secondary" onClick={() => setMainTab(1)}>
                              {strings.trackTabs.pitch}
                            </Button>
                          </FlexItem>
                          {nextTrack && (
                            <FlexItem>
                              <Button
                                variant="link"
                                isInline
                                component={(props) => <Link {...props} to={buildHref(`/track/${nextTrack.id}`)} />}
                              >
                                {strings.trackPage.nextTrack}: {nextTrack.name} →
                              </Button>
                            </FlexItem>
                          )}
                        </Flex>
                      </div>
                    </StackItem>
                  </Stack>
                  );
                })()}
              </div>

              {/* TAB 1: 2. Pitch & objections — Flattened, zero nested cards */}
              <div id="track-workspace-panel-1" role="tabpanel" hidden={mainTab !== 1}>
                {mainTab === 1 && (
                  <Stack hasGutter>
                    {track.discovery && track.discovery.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.trackPage.discoveryHeading}</CardTitle>
                          <CardBody>
                            <div className="spk-flat-list">
                              {track.discovery.map((d, idx) => (
                                <div key={idx} className="spk-flat-item">
                                  <p className="spk-prose" style={{ margin: '0 0 6px 0' }}>
                                    <strong>{strings.trackPage.discoveryAsk}:</strong> {d.ask}
                                  </p>
                                  <p className="spk-prose" style={{ margin: '0 0 6px 0', color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                    <strong>{strings.trackPage.discoveryListenFor}:</strong> {d.listen_for}
                                  </p>
                                  {d.leads_to.length > 0 && (
                                    <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                      <strong>{strings.trackPage.discoveryLeadsTo}:</strong>{' '}
                                      {d.leads_to.map((qid, qIdx) => {
                                        const [tSlug, qSlug] = qid.split('/');
                                        const targetQ = questionById.get(qid) ?? questionBySlug.get(qSlug ?? '');
                                        return (
                                          <span key={qid}>
                                            {qIdx > 0 ? ' · ' : ''}
                                            <Button
                                              variant="link"
                                              isInline
                                              onClick={() => {
                                                if (tSlug === track.id && qSlug) {
                                                  setQaFilter('');
                                                  setDifficultyFilter('');
                                                  setMainTab(2);
                                                  const next = new URLSearchParams(searchParams);
                                                  next.set('q', qSlug);
                                                  setSearchParams(next, { replace: true });
                                                } else {
                                                  navigate(buildHref(`/track/${tSlug}`, { q: qSlug }));
                                                }
                                              }}
                                            >
                                              {targetQ ? `${targetQ.text} →` : qSlug}
                                            </Button>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {track.objections && track.objections.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.trackPage.objectionsHeading}</CardTitle>
                          <CardBody>
                            <div className="spk-flat-list">
                              {track.objections.map((obj, idx) => (
                                <div key={idx} className="spk-flat-item">
                                  <p className="spk-prose" style={{ margin: '0 0 6px 0' }}>
                                    <strong>&ldquo;{obj.they_say}&rdquo;</strong>
                                  </p>
                                  <p className="spk-prose" style={{ margin: 0, color: 'var(--pf-t--global--text--color--subtle)' }}>
                                    {obj.reply}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}
                  </Stack>
                )}
              </div>

              {/* TAB 2: 3. Customer Q&A — Audience-Driven, ZERO nested sub-tabs, ZERO pill spam */}
              <div id="track-workspace-panel-2" role="tabpanel" hidden={mainTab !== 2}>
                {mainTab === 2 && (
                  <Stack hasGutter>
                    {/* Inline Audience Selector — 1 click tailors all answers right on screen */}
                    <StackItem>
                      <div className="spk-audience-bar">
                        <strong style={{ marginInlineEnd: '4px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                          {strings.trackPage.talkingTo}:
                        </strong>
                        <Button
                          size="sm"
                          variant={filters.audiences.length === 0 ? 'primary' : 'secondary'}
                          onClick={() => setAudiences([])}
                        >
                          {strings.trackPage.customerStack.allRoles}
                        </Button>
                        {visibleAudiences.map((aud) => {
                          const selected = filters.audiences.includes(aud.id);
                          return (
                            <Tooltip key={aud.id} content={`${strings.trackPage.caresAbout}: ${aud.cares_about.join(' · ')}`}>
                              <Button
                                id={`aud-${aud.id}`}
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
                        {orderedAudiences.length > 5 && (
                          <Button size="sm" variant="link" onClick={() => setShowAllRoles((v) => !v)}>
                            {showAllRoles
                              ? strings.trackPage.customerStack.fewerRoles
                              : `+ ${orderedAudiences.length - 5} ${strings.trackPage.customerStack.moreRoles}`}
                          </Button>
                        )}
                      </div>
                    </StackItem>

                    {/* Clean Search + optional Stack / Difficulty filter drawer */}
                    <StackItem>
                      <Card isCompact>
                        <CardBody>
                          <Stack hasGutter>
                            <StackItem>
                              <Flex
                                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                alignItems={{ default: 'alignItemsCenter' }}
                                flexWrap={{ default: 'wrap' }}
                                spaceItems={{ default: 'spaceItemsSm' }}
                              >
                                <FlexItem style={{ flex: '1 1 280px' }}>
                                  <SearchInput
                                    aria-label={strings.trackPage.filterQuestionsPlaceholder}
                                    placeholder={strings.trackPage.filterQuestionsPlaceholder}
                                    value={qaFilter}
                                    onChange={(_e, v) => setQaFilter(v)}
                                    onClear={() => setQaFilter('')}
                                  />
                                </FlexItem>
                                <FlexItem>
                                  <Button
                                    id="btn-toggle-qa-filters"
                                    size="sm"
                                    variant={showFilters || activeAdvancedFilterCount > 0 ? 'primary' : 'secondary'}
                                    aria-expanded={showFilters}
                                    onClick={() => setShowFilters((v) => !v)}
                                  >
                                    {strings.trackPage.customizeFilters}
                                    {activeAdvancedFilterCount > 0 ? ` (${activeAdvancedFilterCount})` : ''}
                                  </Button>
                                </FlexItem>
                              </Flex>
                            </StackItem>

                            {showFilters && (
                              <StackItem>
                                <Stack hasGutter>
                                  {trackProducts.length > 1 && (
                                    <StackItem>
                                      <Flex
                                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                        alignItems={{ default: 'alignItemsCenter' }}
                                        flexWrap={{ default: 'wrap' }}
                                        spaceItems={{ default: 'spaceItemsSm' }}
                                        style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}
                                      >
                                        <FlexItem>
                                          <strong>{strings.trackPage.customerStack.label}:</strong>{' '}
                                          {excludedProducts.size > 0 && (
                                            <small style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                                              {strings.trackPage.customerStack.showingPrefix} {displayedStackQuestions.length}{' '}
                                              {strings.trackPage.customerStack.ofLabel} {keywordMatchedQuestions.length}
                                            </small>
                                          )}
                                        </FlexItem>
                                        <FlexItem>
                                          <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                                            <FlexItem>
                                              <Button
                                                size="sm"
                                                variant={
                                                  filters.stackMode === 'all' &&
                                                  excludedProducts.size === 0 &&
                                                  filters.excludedProducts.length === 0
                                                    ? 'primary'
                                                    : 'secondary'
                                                }
                                                onClick={setStackAll}
                                              >
                                                {strings.trackPage.customerStack.allStack}
                                              </Button>
                                            </FlexItem>
                                            {(addonProductIds.length > 0 || filters.stackMode === 'included-only') && (
                                              <FlexItem>
                                                <Button
                                                  size="sm"
                                                  variant={isIncludedOnly ? 'primary' : 'secondary'}
                                                  onClick={setIncludedOnlyStack}
                                                >
                                                  {strings.trackPage.customerStack.includedOnly}
                                                </Button>
                                              </FlexItem>
                                            )}
                                          </Flex>
                                        </FlexItem>
                                      </Flex>
                                      <LabelGroup numLabels={20}>
                                        {trackProducts.map((p) => {
                                          const isExcluded = excludedProducts.has(p.id);
                                          return (
                                            <Label
                                              key={p.id}
                                              isCompact
                                              color={isExcluded ? 'grey' : 'blue'}
                                              variant={isExcluded ? 'outline' : 'filled'}
                                              onClick={() => toggleExcludedProduct(p.id)}
                                            >
                                              {isExcluded ? `✕ ${p.name}` : `✓ ${p.name}`}
                                            </Label>
                                          );
                                        })}
                                      </LabelGroup>
                                    </StackItem>
                                  )}

                                  <StackItem>
                                    <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                                      <FlexItem>
                                        <strong>{strings.trackTabs.difficultyFilter}:</strong>
                                      </FlexItem>
                                      <FlexItem>
                                        <LabelGroup numLabels={10}>
                                          {(['', 'basic', 'intermediate', 'advanced'] as const).map((lvl) => (
                                            <Label
                                              key={lvl || 'all'}
                                              isCompact
                                              color={difficultyFilter === lvl ? 'blue' : 'grey'}
                                              onClick={() => setDifficultyFilter(lvl)}
                                            >
                                              {lvl ? strings.enums.level[lvl] : strings.common.all}
                                            </Label>
                                          ))}
                                        </LabelGroup>
                                      </FlexItem>
                                    </Flex>
                                  </StackItem>
                                </Stack>
                              </StackItem>
                            )}
                          </Stack>
                        </CardBody>
                      </Card>
                    </StackItem>

                    {deepLinkedExcludedQuestion && (
                      <StackItem>
                        <Alert
                          component="div"
                          isInline
                          variant="warning"
                          title={strings.trackPage.customerStack.deepLinkedExcludedTitle}
                        >
                          <p style={{ margin: '0 0 6px 0' }}>{strings.trackPage.customerStack.deepLinkedExcludedBody}</p>
                          <Button variant="link" isInline onClick={() => setStackAll()}>
                            {strings.common.showAllProducts}
                          </Button>
                        </Alert>
                      </StackItem>
                    )}

                    <StackItem>
                      {displayedStackQuestions.length === 0 ? (
                        <Alert
                          component="div"
                          isInline
                          variant="info"
                          title={
                            qaFilter || difficultyFilter || excludedProducts.size > 0
                              ? strings.trackPage.noMatchingFilterQuestions
                              : strings.trackPage.noQuestions
                          }
                        >
                          {(qaFilter || difficultyFilter || excludedProducts.size > 0) && (
                            <Button
                              variant="link"
                              isInline
                              onClick={() => {
                                setQaFilter('');
                                setDifficultyFilter('');
                                setStackAll();
                              }}
                            >
                              {strings.trackPage.resetFilters}
                            </Button>
                          )}
                        </Alert>
                      ) : (
                        <Accordion asDefinitionList={false} headingLevel="h2" isBordered displaySize="lg">
                          {displayedStackQuestions.map((q) => {
                            const isExpanded = expandedSlug === q.slug;
                            const audienceBlocks = resolveAudienceBlocks(q, filters.audiences, audienceMap, (cid) =>
                              isCapabilityAllowedForStack(cid, capProductsMap, excludedProducts),
                            );
                            const demos = filterDemosForAudiences(q.demos, filters.audiences, audienceMap).filter((d) =>
                              isDemoAllowedForStack(d, capProductsMap, excludedProducts, trackProducts),
                            );
                            const qSegNote = effectiveSeg ? q.segment_notes?.[effectiveSeg] : undefined;

                            const qLayers: SolutionLayers = {};
                            for (const cap of q.capability_details) {
                              if (!isCapabilityAllowedForStack(cap.id, capProductsMap, excludedProducts)) continue;
                              const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
                              if (!sl) continue;
                              for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
                                if (k === 'products' && !capHasActiveAddon(cap.id)) continue;
                                if (k === 'platform' && !capHasActivePlatform(cap.id)) continue;
                                if (sl[k] && !qLayers[k]) qLayers[k] = sl[k];
                              }
                            }

                            // Group mapped controls cleanly by framework name
                            const ctrlsByFw = new Map<string, typeof q.controls>();
                            for (const c of q.controls) {
                              if (!ctrlsByFw.has(c.framework_name)) ctrlsByFw.set(c.framework_name, []);
                              ctrlsByFw.get(c.framework_name)!.push(c);
                            }

                            return (
                              <AccordionItem key={q.id} isExpanded={isExpanded}>
                                <AccordionToggle
                                  id={`q-toggle-${q.slug}`}
                                  onClick={() => toggleQuestion(q.slug)}
                                >
                                  <span className="spk-qa-toggle-title">{q.text}</span>
                                </AccordionToggle>
                                <AccordionContent id={`q-content-${q.slug}`}>
                                  {isExpanded && (() => {
                                    const primaryCap =
                                      q.capability_details.find((c) =>
                                        isCapabilityAllowedForStack(c.id, capProductsMap, excludedProducts),
                                      ) ?? q.capability_details[0];
                                    const coreConcept = primaryCap?.concept?.trim();
                                    const coreRisk = primaryCap?.outcomes?.risk?.trim();
                                    return (
                                    <Stack hasGutter>
                                      {/* 1. WHY THIS QUESTION EXISTS — The pain & risk FIRST (never product-driven!) */}
                                      {(q.why_they_ask || coreConcept || coreRisk) && (
                                        <StackItem>
                                          <div className="spk-why-box">
                                            <div className="spk-step-label">{strings.trackPage.qaWhyLabel}</div>
                                            {q.why_they_ask && (
                                              <p className="spk-prose" style={{ margin: '0 0 6px 0' }}>
                                                <strong>{strings.trackPage.qaPainLabel}:</strong> {q.why_they_ask}
                                              </p>
                                            )}
                                            {coreConcept && (
                                              <p className="spk-prose" style={{ margin: coreRisk ? '0 0 6px 0' : 0, color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                                <strong>{strings.trackPage.qaRiskLabel}:</strong> {coreConcept}
                                              </p>
                                            )}
                                            {coreRisk && (
                                              <p className="spk-prose" style={{ margin: 0, color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                                <strong>{strings.trackPage.outcomes.risk}:</strong> {coreRisk}
                                              </p>
                                            )}
                                          </div>
                                        </StackItem>
                                      )}

                                      {/* 2. HOW TO ADDRESS IT — Plain-English story + Audience framing */}
                                      <StackItem>
                                        <div className="spk-step-label">{strings.trackPage.qaHowLabel}</div>
                                        <Stack hasGutter>
                                          {q.say_it_like_this && (
                                            <StackItem>
                                              <div className="spk-callout spk-prose">
                                                <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                              </div>
                                            </StackItem>
                                          )}

                                          {audienceBlocks.length > 0 && (
                                            <StackItem>
                                              <Stack hasGutter>
                                                {audienceBlocks.map((blk) => (
                                                  <StackItem key={blk.audience.id}>
                                                    <div className="spk-audience-panel">
                                                      <div style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                                        <strong>{strings.trackPage.audienceLensHeading}: {blk.audience.name}</strong>
                                                      </div>
                                                      {blk.overrideText && (
                                                        <div className="spk-prose">
                                                          <MarkdownText text={blk.overrideText} />
                                                        </div>
                                                      )}
                                                      {blk.outcomes && (
                                                        <Stack hasGutter style={{ marginTop: blk.overrideText ? 'var(--pf-t--global--spacer--sm)' : 0 }}>
                                                          {blk.outcomes.map((o) => (
                                                            <StackItem key={o.capabilityName}>
                                                              <div style={{ marginBottom: '4px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                                                <strong>{o.capabilityName}</strong>
                                                              </div>
                                                              <DescriptionList isCompact orientation={{ md: 'horizontal' }} horizontalTermWidthModifier={{ md: '12ch' }}>
                                                                <DescriptionListGroup>
                                                                  <DescriptionListTerm>{strings.trackPage.outcomes.risk}</DescriptionListTerm>
                                                                  <DescriptionListDescription>{o.risk}</DescriptionListDescription>
                                                                </DescriptionListGroup>
                                                                <DescriptionListGroup>
                                                                  <DescriptionListTerm>{strings.trackPage.outcomes.metric}</DescriptionListTerm>
                                                                  <DescriptionListDescription>{o.metric}</DescriptionListDescription>
                                                                </DescriptionListGroup>
                                                                <DescriptionListGroup>
                                                                  <DescriptionListTerm>{strings.trackPage.outcomes.effort}</DescriptionListTerm>
                                                                  <DescriptionListDescription>{o.effort}</DescriptionListDescription>
                                                                </DescriptionListGroup>
                                                                <DescriptionListGroup>
                                                                  <DescriptionListTerm>{strings.trackPage.outcomes.money}</DescriptionListTerm>
                                                                  <DescriptionListDescription>{o.money}</DescriptionListDescription>
                                                                </DescriptionListGroup>
                                                              </DescriptionList>
                                                            </StackItem>
                                                          ))}
                                                        </Stack>
                                                      )}
                                                      {blk.defaultAnswer && (
                                                        <div className="spk-prose">
                                                          <MarkdownText text={blk.defaultAnswer} />
                                                        </div>
                                                      )}
                                                    </div>
                                                  </StackItem>
                                                ))}
                                              </Stack>
                                            </StackItem>
                                          )}

                                          {!q.say_it_like_this && !audienceBlocks.some((blk) => Boolean(blk.defaultAnswer)) && (
                                            <StackItem>
                                              <div className="spk-prose">
                                                <MarkdownText text={q.answer} />
                                              </div>
                                            </StackItem>
                                          )}

                                          {qSegNote && segObj && (
                                            <StackItem>
                                              <div className="spk-quiet-note spk-prose">
                                                <strong>{segObj.name}:</strong> <MarkdownText text={qSegNote} />
                                              </div>
                                            </StackItem>
                                          )}

                                          {((q.say_it_like_this && !audienceBlocks.some((blk) => Boolean(blk.defaultAnswer))) || Object.keys(qLayers).length > 0) && (
                                            <StackItem>
                                              <ExpandableSection
                                                toggleText={strings.trackPage.detailsToggle}
                                                isExpanded={Boolean(showDetailsByQ[q.slug])}
                                                onToggle={(_e, expanded) =>
                                                  setShowDetailsByQ((prev) => ({ ...prev, [q.slug]: expanded }))
                                                }
                                              >
                                                <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                                  {q.say_it_like_this && !audienceBlocks.some((blk) => Boolean(blk.defaultAnswer)) && (
                                                    <StackItem>
                                                      <div className="spk-prose">
                                                        <MarkdownText text={q.answer} />
                                                      </div>
                                                    </StackItem>
                                                  )}
                                                  {Object.keys(qLayers).length > 0 && (
                                                    <StackItem>
                                                      <SolutionLayersCard layers={qLayers} />
                                                    </StackItem>
                                                  )}
                                                </Stack>
                                              </ExpandableSection>
                                            </StackItem>
                                          )}
                                        </Stack>
                                      </StackItem>

                                      {/* 3. HOW RED HAT HELPS — Technology LAST, explained in plain English */}
                                      {q.features.length > 0 && (
                                        <StackItem>
                                          <div className="spk-step-label">{strings.trackPage.qaPortfolioLabel}</div>
                                          <ProductBreakdown
                                            features={q.features as ModularFeature[]}
                                            excludedProducts={excludedProducts}
                                            headingLevel="h3"
                                          />
                                        </StackItem>
                                      )}

                                      {/* Quiet progressive disclosure for Demos & Compliance */}
                                      {demos.length > 0 && (
                                        <StackItem>
                                          <ExpandableSection
                                            toggleText={`${strings.trackPage.showItToggle} (${demos.length})`}
                                            isExpanded={Boolean(showDemosByQ[q.slug])}
                                            onToggle={(_e, expanded) =>
                                              setShowDemosByQ((prev) => ({ ...prev, [q.slug]: expanded }))
                                            }
                                          >
                                            <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                              {demos.map((d) => (
                                                <StackItem key={d.id}>
                                                  <DemoViewer demo={d} />
                                                </StackItem>
                                              ))}
                                            </Stack>
                                          </ExpandableSection>
                                        </StackItem>
                                      )}

                                      {q.controls.length > 0 && (
                                        <StackItem>
                                          <ExpandableSection
                                            toggleText={`${strings.trackPage.complianceToggle} (${q.controls.length})`}
                                            isExpanded={Boolean(showComplianceByQ[q.slug])}
                                            onToggle={(_e, expanded) =>
                                              setShowComplianceByQ((prev) => ({ ...prev, [q.slug]: expanded }))
                                            }
                                          >
                                            <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                              {[...ctrlsByFw.entries()].map(([fwName, ctrls]) => (
                                                <StackItem key={fwName}>
                                                  <p style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                                    <strong>{fwName}:</strong>{' '}
                                                    {ctrls.map((c, idx) => (
                                                      <span key={c.id}>
                                                        {idx > 0 ? ', ' : ''}
                                                        <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                                                          {c.key}
                                                        </Link>
                                                      </span>
                                                    ))}
                                                  </p>
                                                </StackItem>
                                              ))}
                                            </Stack>
                                          </ExpandableSection>
                                        </StackItem>
                                      )}

                                      <StackItem>
                                        <OptionalBlocks node={q as unknown as Record<string, unknown>} />
                                      </StackItem>
                                    </Stack>
                                    );
                                  })()}
                                </AccordionContent>
                              </AccordionItem>
                            );
                          })}
                        </Accordion>
                      )}
                    </StackItem>

                    {remainingExcludedQuestions.length > 0 && (
                      <StackItem>
                        <Card isCompact>
                          <CardBody>
                            <ExpandableSection
                              toggleText={`${strings.trackPage.customerStack.addonOnlyHeading} (${remainingExcludedQuestions.length})`}
                              onToggle={(_e, expanded) => setShowExcludedQuestions(expanded)}
                              isExpanded={showExcludedQuestions}
                            >
                              <div className="spk-flat-list" style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                {remainingExcludedQuestions.map((q) => {
                                  const reqProds = [...new Set(q.features.map((f) => f.product_name))];
                                  return (
                                    <div key={q.id} className="spk-product-entry">
                                      <Button variant="link" isInline onClick={() => toggleQuestion(q.slug)}>
                                        <strong>{q.text}</strong>
                                      </Button>
                                      <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                                        <MarkdownText text={q.say_it_like_this ?? q.answer} highlightGlossary={false} />
                                      </div>
                                      <div style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                                        {reqProds.join(' · ')}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </ExpandableSection>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}
                  </Stack>
                )}
              </div>

              {/* TAB 3: 4. Show & prove — Demos & Curated Hands-on Labs */}
              <div id="track-workspace-panel-3" role="tabpanel" hidden={mainTab !== 3}>
                {mainTab === 3 && (
                  <Stack hasGutter>
                    <StackItem>
                      <Title headingLevel="h2" size="xl">
                        {strings.search.groups.demos} ({allTrackDemos.length})
                      </Title>
                    </StackItem>
                    {allTrackDemos.length === 0 ? (
                      <StackItem>
                        <Card>
                          <CardBody>
                            <EmptyState titleText={strings.trackPage.noDemosTitle} headingLevel="h3">
                              <EmptyStateBody>{strings.trackPage.noDemosBody}</EmptyStateBody>
                            </EmptyState>
                          </CardBody>
                        </Card>
                      </StackItem>
                    ) : (
                      allTrackDemos.map((d) => (
                        <StackItem key={d.id}>
                          <DemoViewer demo={d} />
                        </StackItem>
                      ))
                    )}

                    {goDeeperLabs.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>
                            {strings.labsPage.heading} ({goDeeperLabs.length})
                          </CardTitle>
                          <CardBody>
                            <div className="spk-flat-list">
                              {goDeeperLabs.map((l) => (
                                <div key={l.key} className="spk-product-entry">
                                  <Link to={buildHref(`/lab/${l.key}`)}>
                                    <strong>{l.title}</strong>
                                  </Link>
                                  <span style={{ marginInlineStart: '8px', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                    {strings.enums.level[l.level]}
                                    {l.lab_status !== 'ready' ? ` · ${strings.enums.labStatus[l.lab_status]}` : ''}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    <StackItem>
                      <OptionalBlocks node={track as unknown as Record<string, unknown>} />
                    </StackItem>
                  </Stack>
                )}
              </div>
            </SidebarContent>

            <SidebarPanel variant="sticky" className="spk-sidebar-panel spk-no-print">
              <Stack hasGutter>
                {goDeeperLabs.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.handsOnLabsHeading}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {goDeeperLabs.map((l) => (
                            <ListItem key={l.key} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              <Link to={buildHref(`/lab/${l.key}`)}>{l.title}</Link>
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                {stackResources.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.officialDocsHeading}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {stackResources.map((r) => (
                            <ListItem key={r.id} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                              <a href={r.url} target="_blank" rel="noopener noreferrer">
                                {r.title}
                              </a>
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}
              </Stack>
            </SidebarPanel>
          </Sidebar>
        </div>
      </PageSection>
    </>
  );
}
