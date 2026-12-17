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
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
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
import { ProductBreakdown } from '../components/ProductBreakdown';
import { SolutionLayersCard, type SolutionLayers } from '../components/SolutionLayersCard';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import { useReadiness } from '../lib/readiness';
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

export function TrackPage() {
  const { trackId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog, filters, setAudiences, toggleAudience, buildHref } = useApp();
  const { learnedTracks, toggleTrackLearned } = useReadiness();

  const [track, setTrack] = useState<BuiltTrackPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTabByQ, setActiveTabByQ] = useState<Record<string, number>>({});
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [qaFilter, setQaFilter] = useState<string>('');
  const [excludedProducts, setExcludedProducts] = useState<Set<string>>(() => new Set());
  const [showAllRoles, setShowAllRoles] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showDetailsByQ, setShowDetailsByQ] = useState<Record<string, boolean>>({});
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
    setExcludedProducts(new Set());
    setActiveTabByQ({});
    setShowFilters(false);
    setShowDetailsByQ({});
    setShowExcludedQuestions(false);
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
  const resolutionLabels = useMemo(
    () => new Map((catalog?.vocab.resolution ?? []).map((r) => [r.key, r.label])),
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

  const effectiveSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effectiveSeg ? catalog.segments.find((s) => s.id === effectiveSeg) : undefined;
  const visibleQuestions = filterQuestionsForSegment(track.questions, effectiveSeg);

  // Collect all unique products referenced across this track for the modular Customer Stack filter
  const trackProductsMap = new Map<string, { id: string; short: string; name: string; tier: string }>();
  for (const q of visibleQuestions) {
    for (const f of q.features) {
      if (!trackProductsMap.has(f.product)) {
        trackProductsMap.set(f.product, {
          id: f.product,
          short: f.product_short,
          name: f.product_name,
          tier: f.product_tier ?? 'add-on-product',
        });
      }
    }
  }
  const tierRank: Record<string, number> = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
  const trackProducts = [...trackProductsMap.values()].sort(
    (a, b) => (tierRank[a.tier] ?? 9) - (tierRank[b.tier] ?? 9) || a.short.localeCompare(b.short),
  );
  const addonProductIds = trackProducts
    .filter((p) => p.tier === 'add-on-product' || p.tier === 'partner-ecosystem')
    .map((p) => p.id);
  const coreAndIncludedIds = trackProducts
    .filter((p) => p.tier === 'core-platform' || p.tier === 'included-operator')
    .map((p) => p.id);
  const isIncludedOnly =
    addonProductIds.length > 0 &&
    addonProductIds.every((id) => excludedProducts.has(id)) &&
    coreAndIncludedIds.every((id) => !excludedProducts.has(id));

  const toggleExcludedProduct = (prodId: string) => {
    setExcludedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(prodId)) next.delete(prodId);
      else next.add(prodId);
      return next;
    });
  };
  const setIncludedOnlyStack = () => {
    setExcludedProducts(new Set(addonProductIds));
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
  const matchingStackQuestions = keywordMatchedQuestions.filter(
    (q) => q.features.length === 0 || q.features.some((f) => !excludedProducts.has(f.product)),
  );
  const excludedOnlyQuestions = keywordMatchedQuestions.filter(
    (q) => q.features.length > 0 && q.features.every((f) => excludedProducts.has(f.product)),
  );
  const questionById = new Map(track.questions.map((q) => [q.id, q]));
  const questionBySlug = new Map(track.questions.map((q) => [q.slug, q]));
  // Always display all applicable regulations across all regions (no confusing region dropdown filter)
  const applicableRegulations = filterRegulations(track.regulations, effectiveSeg, '');
  const trackSegmentNote = effectiveSeg ? track.segment_notes?.[effectiveSeg] : undefined;
  const isTrackReady = learnedTracks.includes(track.id);

  // Show ONLY labs explicitly curated for this track (never dump unrelated transitive capability labs!)
  const goDeeperLabs = filterLabsForAudiences(track.labs, filters.audiences);

  // Collect all unique demos across this track
  const allDemosMap = new Map<string, BuiltTrackPage['questions'][number]['demos'][number]>();
  for (const q of visibleQuestions) {
    for (const d of filterDemosForAudiences(q.demos, filters.audiences, audienceMap)) {
      if (!allDemosMap.has(d.id)) allDemosMap.set(d.id, d);
    }
  }
  const allTrackDemos = [...allDemosMap.values()];

  // Collect all unique controls across this track
  const allControlsMap = new Map<string, BuiltTrackPage['questions'][number]['controls'][number]>();
  for (const q of visibleQuestions) {
    for (const c of q.controls) {
      if (!allControlsMap.has(c.id)) allControlsMap.set(c.id, c);
    }
  }
  const allTrackControls = [...allControlsMap.values()];

  const activeFilterCount =
    (difficultyFilter ? 1 : 0) + filters.audiences.length + excludedProducts.size;

  // Track-level 4-layer synthesis from capabilities used in visible questions (respects Customer Stack!)
  const trackLayers: SolutionLayers = {};
  const layerCollectors: Record<keyof SolutionLayers, Set<string>> = {
    process: new Set(),
    architecture: new Set(),
    platform: new Set(),
    products: new Set(),
    partners: new Set(),
  };
  for (const q of matchingStackQuestions) {
    for (const cap of q.capability_details) {
      const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
      if (!sl) continue;
      for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
        if (k === 'products' && isIncludedOnly) continue;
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

  // Collect all gaps (track + capabilities)
  const allGapsMap = new Map<string, BuiltTrackPage['gaps'][number]>();
  for (const g of track.gaps) allGapsMap.set(g.id, g);
  for (const q of visibleQuestions) for (const g of q.gaps) allGapsMap.set(g.id, g);
  const allGaps = [...allGapsMap.values()];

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
                    file={track.file}
                    owner={track.owner}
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
                <Alert isInline variant="custom" title={segObj.name}>
                  <Stack hasGutter>
                    {trackSegmentNote && (
                      <StackItem>
                        <MarkdownText text={trackSegmentNote} />
                      </StackItem>
                    )}
                    {applicableRegulations.length > 0 && (
                      <StackItem>
                        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                          <FlexItem>
                            <strong>{strings.trackPage.segmentRegulations}:</strong>
                          </FlexItem>
                          <FlexItem>
                            <LabelGroup numLabels={10}>
                              {applicableRegulations.map((r) => (
                                <Label
                                  key={r.id}
                                  color="blue"
                                  isCompact
                                  onClick={() => navigate(buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`))}
                                >
                                  {r.region.toUpperCase()} · {r.aliases?.[0] ?? r.name}
                                </Label>
                              ))}
                            </LabelGroup>
                          </FlexItem>
                        </Flex>
                      </StackItem>
                    )}
                  </Stack>
                </Alert>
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
                  eventKey={1}
                  tabContentId="track-workspace-panel-1"
                  title={
                    <TabTitleText>
                      {strings.trackTabs.pitch} ({(track.objections?.length ?? 0) + (track.discovery?.length ?? 0)})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={2}
                  tabContentId="track-workspace-panel-2"
                  title={
                    <TabTitleText>
                      {strings.trackTabs.qa} ({matchingStackQuestions.length})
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
              {/* TAB 0: 1. Learn the basics */}
              <div id="track-workspace-panel-0" role="tabpanel" hidden={mainTab !== 0}>
                {mainTab === 0 && (
                  <Stack hasGutter>
                    <StackItem>
                      <Card>
                        <CardTitle>
                          {strings.trackPage.primerHeading}{' '}
                          <Label isCompact variant="outline">
                            {track.primer_minutes} {strings.common.readTimeSuffix}
                          </Label>
                        </CardTitle>
                        <CardBody>
                          <MarkdownText text={track.primer} />
                        </CardBody>
                      </Card>
                    </StackItem>

                    {Object.keys(trackLayers).length > 0 && (
                      <StackItem>
                        <SolutionLayersCard layers={trackLayers} compact={false} />
                      </StackItem>
                    )}

                    {trackProducts.length > 0 && (
                      <StackItem>
                        <Card isCompact>
                          <CardTitle>{strings.trackPage.focusStackHeading}</CardTitle>
                          <CardBody>
                            <Stack hasGutter>
                              <StackItem>
                                <small style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                                  {strings.trackPage.focusStackSubtitle}
                                </small>
                              </StackItem>
                              <StackItem>
                                <LabelGroup numLabels={12}>
                                  {trackProducts.map((p) => (
                                    <Label
                                      key={p.id}
                                      color={
                                        p.tier === 'core-platform'
                                          ? 'blue'
                                          : p.tier === 'included-operator'
                                            ? 'green'
                                            : 'orange'
                                      }
                                      onClick={() => navigate(buildHref(`/product/${p.id}`))}
                                    >
                                      {p.short}
                                    </Label>
                                  ))}
                                </LabelGroup>
                              </StackItem>
                            </Stack>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    <StackItem>
                      <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                        <FlexItem>
                          <Button variant="primary" onClick={() => setMainTab(1)}>
                            {strings.trackTabs.pitch} →
                          </Button>
                        </FlexItem>
                        <FlexItem>
                          <Button variant="secondary" onClick={() => setMainTab(2)}>
                            {strings.trackTabs.qa} ({matchingStackQuestions.length}) →
                          </Button>
                        </FlexItem>
                      </Flex>
                    </StackItem>
                  </Stack>
                )}
              </div>

              {/* TAB 1: 2. Pitch & objections */}
              <div id="track-workspace-panel-1" role="tabpanel" hidden={mainTab !== 1}>
                {mainTab === 1 && (
                  <Stack hasGutter>
                    {track.story && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.prepSheet.storyHeading}</CardTitle>
                          <CardBody>
                            <Stack hasGutter>
                              <StackItem>
                                <div className="spk-callout">
                                  <strong>{track.story.headline}</strong>
                                </div>
                              </StackItem>
                              <StackItem>
                                <DescriptionList isCompact isHorizontal>
                                  <DescriptionListGroup>
                                    <DescriptionListTerm>{strings.prepSheet.storyToday}</DescriptionListTerm>
                                    <DescriptionListDescription>{track.story.today}</DescriptionListDescription>
                                  </DescriptionListGroup>
                                  <DescriptionListGroup>
                                    <DescriptionListTerm>{strings.prepSheet.storyIfNothingChanges}</DescriptionListTerm>
                                    <DescriptionListDescription>{track.story.if_nothing_changes}</DescriptionListDescription>
                                  </DescriptionListGroup>
                                  <DescriptionListGroup>
                                    <DescriptionListTerm>{strings.prepSheet.storyAfter}</DescriptionListTerm>
                                    <DescriptionListDescription>{track.story.after}</DescriptionListDescription>
                                  </DescriptionListGroup>
                                </DescriptionList>
                              </StackItem>
                            </Stack>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {track.discovery && track.discovery.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.trackPage.discoveryHeading}</CardTitle>
                          <CardBody>
                            <Stack hasGutter>
                              {track.discovery.map((d, idx) => (
                                <StackItem key={idx}>
                                  <Card isCompact>
                                    <CardBody>
                                      <Content>
                                        <p>
                                          <strong>{strings.trackPage.discoveryAsk}:</strong> {d.ask}
                                        </p>
                                        <p>
                                          <strong>{strings.trackPage.discoveryListenFor}:</strong> {d.listen_for}
                                        </p>
                                      </Content>
                                      <LabelGroup categoryName={strings.trackPage.discoveryLeadsTo} numLabels={6}>
                                        {d.leads_to.map((qid) => {
                                          const [tSlug, qSlug] = qid.split('/');
                                          const targetQ = questionById.get(qid) ?? questionBySlug.get(qSlug ?? '');
                                          return (
                                            <Label
                                              key={qid}
                                              isCompact
                                              color="blue"
                                              onClick={() => {
                                                if (tSlug === track.id && qSlug) {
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
                                            </Label>
                                          );
                                        })}
                                      </LabelGroup>
                                    </CardBody>
                                  </Card>
                                </StackItem>
                              ))}
                            </Stack>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {track.objections && track.objections.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.trackPage.objectionsHeading}</CardTitle>
                          <CardBody>
                            <Stack hasGutter>
                              {track.objections.map((obj, idx) => (
                                <StackItem key={idx}>
                                  <Card isCompact>
                                    <CardTitle>&ldquo;{obj.they_say}&rdquo;</CardTitle>
                                    <CardBody>
                                      <div className="spk-callout">
                                        <strong>{strings.trackPage.objectionsReply}:</strong> {obj.reply}
                                      </div>
                                    </CardBody>
                                  </Card>
                                </StackItem>
                              ))}
                            </Stack>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {allGaps.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>{strings.trackPage.gapsHeading}</CardTitle>
                          <CardBody>
                            <List>
                              {allGaps.map((g) => (
                                <ListItem key={g.id}>
                                  <strong>{g.name}:</strong> {g.statement}
                                  {g.mitigation && (
                                    <div>
                                      <em>{strings.blocks.mitigation}:</em> {g.mitigation}
                                    </div>
                                  )}
                                </ListItem>
                              ))}
                            </List>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}
                  </Stack>
                )}
              </div>

              {/* TAB 2: 3. Customer Q&A */}
              <div id="track-workspace-panel-2" role="tabpanel" hidden={mainTab !== 2}>
                {mainTab === 2 && (
                  <Stack hasGutter>
                    {/* Clean single-row Search + collapsible Customer Stack & Role filter */}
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
                                    variant={showFilters || activeFilterCount > 0 ? 'primary' : 'secondary'}
                                    aria-expanded={showFilters}
                                    onClick={() => setShowFilters((v) => !v)}
                                  >
                                    {strings.trackPage.customizeFilters}
                                    {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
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
                                              {strings.trackPage.customerStack.showingPrefix} {matchingStackQuestions.length}{' '}
                                              {strings.trackPage.customerStack.ofLabel} {visibleQuestions.length}
                                            </small>
                                          )}
                                        </FlexItem>
                                        <FlexItem>
                                          <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                                            <FlexItem>
                                              <Button
                                                size="sm"
                                                variant={excludedProducts.size === 0 ? 'primary' : 'secondary'}
                                                onClick={() => setExcludedProducts(new Set())}
                                              >
                                                {strings.trackPage.customerStack.allStack}
                                              </Button>
                                            </FlexItem>
                                            {addonProductIds.length > 0 && (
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
                                          const color = isExcluded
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
                                              variant={isExcluded ? 'outline' : 'filled'}
                                              onClick={() => toggleExcludedProduct(p.id)}
                                            >
                                              {isExcluded ? `✕ ${p.short}` : `✓ ${p.short}`}
                                            </Label>
                                          );
                                        })}
                                      </LabelGroup>
                                    </StackItem>
                                  )}

                                  <StackItem>
                                    <Flex
                                      alignItems={{ default: 'alignItemsCenter' }}
                                      flexWrap={{ default: 'wrap' }}
                                      spaceItems={{ default: 'spaceItemsXs' }}
                                    >
                                      <FlexItem style={{ marginInlineEnd: 'var(--pf-t--global--spacer--xs)' }}>
                                        <strong>{strings.trackPage.talkingTo}:</strong>
                                      </FlexItem>
                                      <FlexItem>
                                        <Button
                                          size="sm"
                                          variant={filters.audiences.length === 0 ? 'primary' : 'secondary'}
                                          onClick={() => setAudiences([])}
                                        >
                                          {strings.trackPage.customerStack.allRoles}
                                        </Button>
                                      </FlexItem>
                                      {visibleAudiences.map((aud) => {
                                        const selected = filters.audiences.includes(aud.id);
                                        return (
                                          <FlexItem key={aud.id}>
                                            <Tooltip content={`${strings.trackPage.caresAbout}: ${aud.cares_about.join(' · ')}`}>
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
                                          </FlexItem>
                                        );
                                      })}
                                      {orderedAudiences.length > 5 && (
                                        <FlexItem>
                                          <Button
                                            size="sm"
                                            variant="link"
                                            onClick={() => setShowAllRoles((v) => !v)}
                                          >
                                            {showAllRoles
                                              ? strings.trackPage.customerStack.fewerRoles
                                              : `+ ${orderedAudiences.length - 5} ${strings.trackPage.customerStack.moreRoles}`}
                                          </Button>
                                        </FlexItem>
                                      )}
                                    </Flex>
                                  </StackItem>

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

                    <StackItem>
                      {matchingStackQuestions.length === 0 ? (
                        <Alert isInline variant="info" title={strings.trackPage.noQuestions} />
                      ) : (
                        <Accordion asDefinitionList={false} isBordered displaySize="lg">
                          {matchingStackQuestions.map((q) => {
                            const isExpanded = expandedSlug === q.slug;
                            const activeTab = activeTabByQ[q.slug] ?? 0;
                            const audienceBlocks = resolveAudienceBlocks(q, filters.audiences, audienceMap);
                            const demos = filterDemosForAudiences(q.demos, filters.audiences, audienceMap);
                            const qSegNote = effectiveSeg ? q.segment_notes?.[effectiveSeg] : undefined;

                            const qLayers: SolutionLayers = {};
                            for (const cap of q.capability_details) {
                              const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
                              if (!sl) continue;
                              for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
                                if (k === 'products' && isIncludedOnly) continue;
                                if (sl[k] && !qLayers[k]) qLayers[k] = sl[k];
                              }
                            }

                            const activeProds = [
                              ...new Map(
                                q.features
                                  .filter((f) => !excludedProducts.has(f.product))
                                  .map((f) => [f.product, f]),
                              ).values(),
                            ];

                            return (
                              <AccordionItem key={q.id} isExpanded={isExpanded}>
                                <AccordionToggle
                                  id={`q-toggle-${q.slug}`}
                                  onClick={() => toggleQuestion(q.slug)}
                                >
                                  <Flex
                                    justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                    alignItems={{ default: 'alignItemsCenter' }}
                                    flexWrap={{ default: 'wrap' }}
                                    spaceItems={{ default: 'spaceItemsSm' }}
                                  >
                                    <FlexItem className="spk-qa-toggle-title">{q.text}</FlexItem>
                                    {activeProds.length > 0 && (
                                      <FlexItem>
                                        <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }} alignItems={{ default: 'alignItemsCenter' }}>
                                          {activeProds.map((fp) => (
                                            <FlexItem key={fp.product}>
                                              <Label
                                                isCompact
                                                color={
                                                  fp.product_tier === 'core-platform'
                                                    ? 'blue'
                                                    : fp.product_tier === 'included-operator'
                                                      ? 'green'
                                                      : 'orange'
                                                }
                                              >
                                                {fp.product_short}
                                              </Label>
                                            </FlexItem>
                                          ))}
                                        </Flex>
                                      </FlexItem>
                                    )}
                                  </Flex>
                                </AccordionToggle>
                                <AccordionContent id={`q-content-${q.slug}`}>
                                  {isExpanded && (
                                    <Stack hasGutter>
                                      {q.say_it_like_this && (
                                        <StackItem>
                                          <div className="spk-callout">
                                            <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                          </div>
                                        </StackItem>
                                      )}

                                      <StackItem>
                                        <Tabs
                                          activeKey={activeTab}
                                          onSelect={(_e, key) =>
                                            setActiveTabByQ((prev) => ({ ...prev, [q.slug]: Number(key) }))
                                          }
                                          aria-label={q.text}
                                        >
                                          <Tab
                                            eventKey={0}
                                            title={<TabTitleText>{strings.trackPage.tabs.answer}</TabTitleText>}
                                          >
                                            <Stack hasGutter style={{ paddingTop: 'var(--pf-t--global--spacer--md)' }}>
                                              <StackItem>
                                                <MarkdownText text={q.answer} />
                                              </StackItem>
                                              {q.features.length > 0 && (
                                                <StackItem>
                                                  <ProductBreakdown features={q.features} excludedProducts={excludedProducts} />
                                                </StackItem>
                                              )}
                                              {qSegNote && segObj && (
                                                <StackItem>
                                                  <Alert isInline variant="info" title={segObj.name}>
                                                    <MarkdownText text={qSegNote} />
                                                  </Alert>
                                                </StackItem>
                                              )}
                                              {(Object.keys(qLayers).length > 0 || q.why_they_ask) && (
                                                <StackItem>
                                                  <ExpandableSection
                                                    toggleText={strings.trackPage.detailsToggle}
                                                    isExpanded={Boolean(showDetailsByQ[q.slug])}
                                                    onToggle={(_e, expanded) =>
                                                      setShowDetailsByQ((prev) => ({ ...prev, [q.slug]: expanded }))
                                                    }
                                                  >
                                                    <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                                      {q.why_they_ask && (
                                                        <StackItem>
                                                          <Content>
                                                            <p>
                                                              <strong>{strings.trackPage.whyTheyAsk}:</strong> {q.why_they_ask}
                                                            </p>
                                                          </Content>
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
                                              <StackItem>
                                                <OptionalBlocks node={q as unknown as Record<string, unknown>} />
                                              </StackItem>
                                            </Stack>
                                          </Tab>

                                          <Tab
                                            eventKey={1}
                                            title={<TabTitleText>{strings.trackPage.tabs.audience}</TabTitleText>}
                                          >
                                            <Stack hasGutter style={{ paddingTop: 'var(--pf-t--global--spacer--md)' }}>
                                              {audienceBlocks.length === 0 ? (
                                                <StackItem>
                                                  <Alert isInline variant="info" title={strings.trackPage.noAudienceSelected} />
                                                </StackItem>
                                              ) : (
                                                audienceBlocks.map((blk) => (
                                                  <StackItem key={blk.audience.id}>
                                                    <Card isCompact>
                                                      <CardTitle>
                                                        {blk.audience.name}{' '}
                                                        <Label isCompact variant="outline">
                                                          {strings.enums.audienceGroup[blk.audience.group]}
                                                        </Label>
                                                      </CardTitle>
                                                      <CardBody>
                                                        {blk.overrideText && <MarkdownText text={blk.overrideText} />}
                                                        {blk.outcomes && (
                                                          <Stack hasGutter>
                                                            {blk.outcomes.map((o) => (
                                                              <StackItem key={o.capabilityName}>
                                                                <strong>{o.capabilityName}</strong>
                                                                <DescriptionList isCompact isHorizontal>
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
                                                        {blk.defaultAnswer && <MarkdownText text={blk.defaultAnswer} />}
                                                      </CardBody>
                                                    </Card>
                                                  </StackItem>
                                                ))
                                              )}
                                            </Stack>
                                          </Tab>

                                          <Tab
                                            eventKey={2}
                                            title={
                                              <TabTitleText>
                                                {strings.trackPage.tabs.showIt} ({demos.length})
                                              </TabTitleText>
                                            }
                                          >
                                            <Stack hasGutter style={{ paddingTop: 'var(--pf-t--global--spacer--md)' }}>
                                              {demos.length === 0 ? (
                                                <StackItem>
                                                  <EmptyState titleText={strings.trackPage.noDemosTitle} headingLevel="h3">
                                                    <EmptyStateBody>{strings.trackPage.noDemosBody}</EmptyStateBody>
                                                    <EmptyStateFooter>
                                                      <EmptyStateActions>
                                                        <Button
                                                          variant="secondary"
                                                          component={(props) => <Link {...props} to={buildHref('/contribute')} />}
                                                        >
                                                          {strings.trackPage.contributeLink}
                                                        </Button>
                                                      </EmptyStateActions>
                                                    </EmptyStateFooter>
                                                  </EmptyState>
                                                </StackItem>
                                              ) : (
                                                demos.map((d) => (
                                                  <StackItem key={d.id}>
                                                    <DemoViewer demo={d} />
                                                  </StackItem>
                                                ))
                                              )}
                                            </Stack>
                                          </Tab>

                                          <Tab
                                            eventKey={3}
                                            title={
                                              <TabTitleText>
                                                {strings.trackPage.tabs.frameworks} ({q.controls.length})
                                              </TabTitleText>
                                            }
                                          >
                                            <Stack hasGutter style={{ paddingTop: 'var(--pf-t--global--spacer--md)' }}>
                                              {q.controls.length === 0 ? (
                                                <StackItem>
                                                  <Content>
                                                    <p>{strings.trackPage.frameworksNone}</p>
                                                  </Content>
                                                </StackItem>
                                              ) : (
                                                <>
                                                  <StackItem>
                                                    <Content>
                                                      <p style={{ marginBottom: 0 }}>
                                                        <small>{strings.frameworksPage.trackControlHint}</small>
                                                      </p>
                                                    </Content>
                                                  </StackItem>
                                                  <StackItem>
                                                    <LabelGroup numLabels={12}>
                                                      {q.controls.map((c) => (
                                                        <Label
                                                          key={c.id}
                                                          variant="outline"
                                                          onClick={() =>
                                                            navigate(
                                                              buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`),
                                                            )
                                                          }
                                                        >
                                                          {c.framework_name} {c.key} · {resolutionLabels.get(c.resolution) ?? c.resolution}
                                                        </Label>
                                                      ))}
                                                    </LabelGroup>
                                                  </StackItem>
                                                </>
                                              )}
                                            </Stack>
                                          </Tab>
                                        </Tabs>
                                      </StackItem>
                                    </Stack>
                                  )}
                                </AccordionContent>
                              </AccordionItem>
                            );
                          })}
                        </Accordion>
                      )}
                    </StackItem>

                    {excludedOnlyQuestions.length > 0 && (
                      <StackItem>
                        <Card isCompact>
                          <CardBody>
                            <ExpandableSection
                              toggleText={`${strings.trackPage.customerStack.addonOnlyHeading} (${excludedOnlyQuestions.length})`}
                              onToggle={(_e, expanded) => setShowExcludedQuestions(expanded)}
                              isExpanded={showExcludedQuestions}
                            >
                              <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                                {excludedOnlyQuestions.map((q) => {
                                  const reqProds = [...new Set(q.features.map((f) => f.product_short))];
                                  return (
                                    <StackItem key={q.id}>
                                      <Flex
                                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                        alignItems={{ default: 'alignItemsCenter' }}
                                        flexWrap={{ default: 'wrap' }}
                                        spaceItems={{ default: 'spaceItemsSm' }}
                                      >
                                        <FlexItem>
                                          <strong>{q.text}</strong>
                                          <div>
                                            <small style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                                              {q.say_it_like_this ? (
                                                q.say_it_like_this
                                              ) : (
                                                <MarkdownText text={q.answer} highlightGlossary={false} />
                                              )}
                                            </small>
                                          </div>
                                        </FlexItem>
                                        <FlexItem>
                                          <LabelGroup numLabels={6}>
                                            {reqProds.map((ps) => (
                                              <Label key={ps} isCompact variant="outline" color="orange">
                                                {ps}
                                              </Label>
                                            ))}
                                          </LabelGroup>
                                        </FlexItem>
                                      </Flex>
                                    </StackItem>
                                  );
                                })}
                              </Stack>
                            </ExpandableSection>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}
                  </Stack>
                )}
              </div>

              {/* TAB 3: 4. Show & prove */}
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
                            <List>
                              {goDeeperLabs.map((l) => (
                                <ListItem key={l.key}>
                                  <Link to={buildHref(`/lab/${l.key}`)}>
                                    <strong>{l.title}</strong>
                                  </Link>{' '}
                                  <Label isCompact color="blue">
                                    {strings.enums.level[l.level]}
                                  </Label>{' '}
                                  <Label isCompact color={l.lab_status === 'ready' ? 'green' : 'orange'}>
                                    {strings.enums.labStatus[l.lab_status]}
                                  </Label>
                                </ListItem>
                              ))}
                            </List>
                          </CardBody>
                        </Card>
                      </StackItem>
                    )}

                    {allTrackControls.length > 0 && (
                      <StackItem>
                        <Card>
                          <CardTitle>
                            {strings.frameworksPage.heading} ({allTrackControls.length})
                          </CardTitle>
                          <CardBody>
                            <LabelGroup numLabels={20}>
                              {allTrackControls.map((c) => (
                                <Label
                                  key={c.id}
                                  variant="outline"
                                  onClick={() =>
                                    navigate(buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`))
                                  }
                                >
                                  {c.framework_name} {c.key}
                                </Label>
                              ))}
                            </LabelGroup>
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
                              <Link to={buildHref(`/lab/${l.key}`)}>
                                {l.title}
                              </Link>
                              {l.lab_status !== 'ready' && (
                                <>
                                  {' '}
                                  <Label isCompact color="orange">
                                    {strings.enums.labStatus[l.lab_status]}
                                  </Label>
                                </>
                              )}
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                {track.resources.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.officialDocsHeading}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {track.resources.map((r) => (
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
