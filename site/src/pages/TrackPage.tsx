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
import { FeaturesTable } from '../components/FeaturesTable';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { ProductBreakdown } from '../components/ProductBreakdown';
import { SolutionLayerBadges, SolutionLayersCard, type SolutionLayers } from '../components/SolutionLayersCard';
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

  const expandedSlug = searchParams.get('q') ?? '';
  const [mainTab, setMainTab] = useState<number>(() => (expandedSlug ? 2 : 0));

  useEffect(() => {
    if (expandedSlug) setMainTab(2);
  }, [expandedSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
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
  const toggleExcludedProduct = (prodId: string) => {
    setExcludedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(prodId)) next.delete(prodId);
      else next.add(prodId);
      return next;
    });
  };
  const setIncludedOnlyStack = () => {
    setExcludedProducts(
      new Set(trackProducts.filter((p) => p.tier === 'add-on-product' || p.tier === 'partner-ecosystem').map((p) => p.id)),
    );
  };
  const filteredQuestions = visibleQuestions.filter((q) => {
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
  // Always display all applicable regulations across all regions (no confusing region dropdown filter)
  const applicableRegulations = filterRegulations(track.regulations, effectiveSeg, '');
  const trackSegmentNote = effectiveSeg ? track.segment_notes?.[effectiveSeg] : undefined;
  const isTrackReady = learnedTracks.includes(track.id);

  // Collect all labs for side panel "Go deeper"
  const allLabsMap = new Map<string, BuiltTrackPage['labs'][number]>();
  for (const l of track.labs) allLabsMap.set(l.key, l);
  for (const q of visibleQuestions) for (const l of q.labs) allLabsMap.set(l.key, l);
  const goDeeperLabs = filterLabsForAudiences([...allLabsMap.values()], filters.audiences);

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

  // Stage strip: lit stages from visible questions
  const stageProducts = new Map<string, string[]>();
  for (const q of visibleQuestions) {
    for (const f of q.features) {
      for (const st of f.stages) {
        if (!stageProducts.has(st)) stageProducts.set(st, []);
        const list = stageProducts.get(st)!;
        if (!list.includes(f.product_short)) list.push(f.product_short);
      }
    }
  }

  // Track-level 4-layer synthesis from capabilities used in visible questions
  const trackLayers: SolutionLayers = {};
  const layerCollectors: Record<keyof SolutionLayers, Set<string>> = {
    process: new Set(),
    architecture: new Set(),
    platform: new Set(),
    products: new Set(),
    partners: new Set(),
  };
  for (const q of visibleQuestions) {
    for (const cap of q.capability_details) {
      const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
      if (!sl) continue;
      for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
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

  const audiencesByGroup = {
    executive: catalog.audiences.filter((a) => a.group === 'executive'),
    manager: catalog.audiences.filter((a) => a.group === 'manager'),
    practitioner: catalog.audiences.filter((a) => a.group === 'practitioner'),
  };

  const applyPreset = (ids: string[]) => {
    const valid = ids.filter((id) => audienceMap.has(id));
    setAudiences(valid);
  };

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
                      {strings.trackTabs.qa} ({visibleQuestions.length})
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

                    <StackItem>
                      <Title headingLevel="h2" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                        {strings.trackPage.stagesHeading}
                      </Title>
                      <div className="spk-stage-strip">
                        {catalog.vocab.stages.map((st) => {
                          const prods = stageProducts.get(st.key) ?? [];
                          const lit = prods.length > 0;
                          return (
                            <Card
                              key={st.key}
                              isCompact
                              isFullHeight
                              className={lit ? 'spk-stage-lit' : 'spk-stage-unlit'}
                            >
                              <CardTitle>{st.label}</CardTitle>
                              <CardBody>
                                {lit ? (
                                  <LabelGroup>
                                    {prods.map((p) => (
                                      <Label key={p} isCompact color="blue">
                                        {p}
                                      </Label>
                                    ))}
                                  </LabelGroup>
                                ) : (
                                  <span>—</span>
                                )}
                              </CardBody>
                            </Card>
                          );
                        })}
                      </div>
                    </StackItem>

                    <StackItem>
                      <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                        <FlexItem>
                          <Button variant="primary" onClick={() => setMainTab(1)}>
                            {strings.trackTabs.pitch} →
                          </Button>
                        </FlexItem>
                        <FlexItem>
                          <Button variant="secondary" onClick={() => setMainTab(2)}>
                            {strings.trackTabs.qa} ({visibleQuestions.length}) →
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
                                      <LabelGroup categoryName={strings.trackPage.discoveryLeadsTo}>
                                        {d.leads_to.map((qid) => {
                                          const [tSlug, qSlug] = qid.split('/');
                                          return (
                                            <Label
                                              key={qid}
                                              isCompact
                                              color="blue"
                                              onClick={() => navigate(buildHref(`/track/${tSlug}`, { q: qSlug }))}
                                            >
                                              {qSlug}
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
                    {/* Search, difficulty & clean wrapping role selector */}
                    <StackItem>
                      <Card isCompact>
                        <CardBody>
                          <Stack hasGutter>
                            <StackItem>
                              <Flex
                                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                alignItems={{ default: 'alignItemsCenter' }}
                                flexWrap={{ default: 'wrap' }}
                                spaceItems={{ default: 'spaceItemsMd' }}
                              >
                                <FlexItem style={{ flex: '1 1 260px' }}>
                                  <SearchInput
                                    aria-label={strings.trackPage.filterQuestionsPlaceholder}
                                    placeholder={strings.trackPage.filterQuestionsPlaceholder}
                                    value={qaFilter}
                                    onChange={(_e, v) => setQaFilter(v)}
                                    onClear={() => setQaFilter('')}
                                  />
                                </FlexItem>
                                <FlexItem>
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
                                </FlexItem>
                              </Flex>
                            </StackItem>

                            <StackItem>
                              <Flex
                                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                alignItems={{ default: 'alignItemsCenter' }}
                                flexWrap={{ default: 'wrap' }}
                                spaceItems={{ default: 'spaceItemsSm' }}
                              >
                                <FlexItem>
                                  <strong>{strings.trackPage.talkingTo}:</strong>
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
                            </StackItem>

                            <StackItem>
                              <div className="spk-role-groups">
                                {(['executive', 'manager', 'practitioner'] as const).map((grp) => (
                                  <div key={grp} className="spk-role-row">
                                    <span className="spk-role-row-label">
                                      {strings.enums.audienceGroup[grp]}
                                    </span>
                                    {audiencesByGroup[grp].map((aud) => {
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
                                  </div>
                                ))}
                              </div>
                            </StackItem>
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
                                    <strong>{strings.trackPage.customerStack.label}:</strong>
                                  </FlexItem>
                                  <FlexItem>
                                    <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                                      <FlexItem>
                                        <Button
                                          size="sm"
                                          variant={excludedProducts.size === 0 ? 'primary' : 'tertiary'}
                                          onClick={() => setExcludedProducts(new Set())}
                                        >
                                          {strings.trackPage.customerStack.allStack}
                                        </Button>
                                      </FlexItem>
                                      {trackProducts.some((p) => p.tier === 'add-on-product') && (
                                        <FlexItem>
                                          <Button size="sm" variant="tertiary" onClick={setIncludedOnlyStack}>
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
                          </Stack>
                        </CardBody>
                      </Card>
                    </StackItem>

                    <StackItem>
                      {filteredQuestions.length === 0 ? (
                        <Alert isInline variant="info" title={strings.trackPage.noQuestions} />
                      ) : (
                        <Accordion asDefinitionList={false} isBordered displaySize="lg">
                          {filteredQuestions.map((q) => {
                            const isExpanded = expandedSlug === q.slug;
                            const activeTab = activeTabByQ[q.slug] ?? 0;
                            const audienceBlocks = resolveAudienceBlocks(q, filters.audiences, audienceMap);
                            const demos = filterDemosForAudiences(q.demos, filters.audiences, audienceMap);
                            const qSegNote = effectiveSeg ? q.segment_notes?.[effectiveSeg] : undefined;

                            // Aggregate 4-layer solution breakdown for this question's capabilities
                            const qLayers: SolutionLayers = {};
                            for (const cap of q.capability_details) {
                              const sl = (cap as { solution_layers?: SolutionLayers }).solution_layers;
                              if (!sl) continue;
                              for (const k of ['process', 'architecture', 'platform', 'products', 'partners'] as const) {
                                if (sl[k] && !qLayers[k]) qLayers[k] = sl[k];
                              }
                            }

                            const qProds = [...new Map(q.features.map((f) => [f.product, f])).values()];
                            const activeFeatures = q.features.filter((f) => !excludedProducts.has(f.product));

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
                                    <FlexItem>
                                      <Flex spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }} alignItems={{ default: 'alignItemsCenter' }}>
                                        {qProds.map((fp) => {
                                          const ex = excludedProducts.has(fp.product);
                                          return (
                                            <FlexItem key={fp.product}>
                                              <Label
                                                isCompact
                                                variant={ex ? 'outline' : 'filled'}
                                                color={
                                                  ex
                                                    ? 'grey'
                                                    : fp.product_tier === 'core-platform'
                                                      ? 'blue'
                                                      : fp.product_tier === 'included-operator'
                                                        ? 'green'
                                                        : 'orange'
                                                }
                                              >
                                                {ex ? `✕ ${fp.product_short}` : fp.product_short}
                                              </Label>
                                            </FlexItem>
                                          );
                                        })}
                                        <FlexItem>
                                          <SolutionLayerBadges layers={qLayers} />
                                        </FlexItem>
                                      </Flex>
                                    </FlexItem>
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
                                              {Object.keys(qLayers).length > 0 && (
                                                <StackItem>
                                                  <SolutionLayersCard layers={qLayers} />
                                                </StackItem>
                                              )}
                                              {q.why_they_ask && (
                                                <StackItem>
                                                  <Content>
                                                    <p>
                                                      <strong>{strings.trackPage.whyTheyAsk}:</strong> {q.why_they_ask}
                                                    </p>
                                                  </Content>
                                                </StackItem>
                                              )}
                                              {qSegNote && segObj && (
                                                <StackItem>
                                                  <Alert isInline variant="info" title={segObj.name}>
                                                    <MarkdownText text={qSegNote} />
                                                  </Alert>
                                                </StackItem>
                                              )}
                                              {activeFeatures.length > 0 && (
                                                <StackItem>
                                                  <FeaturesTable features={activeFeatures} />
                                                </StackItem>
                                              )}
                                              <StackItem>
                                                <NodeMetaBar
                                                  file={q.file}
                                                  owner={q.owner}
                                                  status={q.status}
                                                  reviewed={q.reviewed}
                                                  stale={q.stale}
                                                />
                                              </StackItem>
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
                <StackItem>
                  <Button
                    isBlock
                    variant="primary"
                    component={(props) => <Link {...props} to={buildHref(`/prep/${track.id}`)} />}
                  >
                    {strings.trackPage.buildPrepSheet}
                  </Button>
                </StackItem>
                <StackItem>
                  <Button
                    isBlock
                    variant="secondary"
                    component={(props) => <Link {...props} to={buildHref('/practice')} />}
                  >
                    {strings.home.practiceCardCta}
                  </Button>
                </StackItem>

                {goDeeperLabs.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.goDeeper}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {goDeeperLabs.map((l) => (
                            <ListItem key={l.key}>
                              <Link to={buildHref(`/lab/${l.key}`)}>
                                {l.title}
                              </Link>{' '}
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

                {track.resources.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.readMore}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {track.resources.map((r) => (
                            <ListItem key={r.id}>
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

                <StackItem>
                  <Card isCompact>
                    <CardTitle>{strings.trackPage.maturityLegend}</CardTitle>
                    <CardBody>
                      <LabelGroup>
                        {catalog.vocab.maturity.map((m) => (
                          <MaturityLabel key={m.key} maturityKey={m.key} />
                        ))}
                      </LabelGroup>
                    </CardBody>
                  </Card>
                </StackItem>
              </Stack>
            </SidebarPanel>
          </Sidebar>
        </div>
      </PageSection>
    </>
  );
}
