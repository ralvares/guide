import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Alert,
  Breadcrumb,
  BreadcrumbItem,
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
  FormSelect,
  FormSelectOption,
  Label,
  LabelGroup,
  List,
  ListItem,
  PageSection,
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
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
} from '@patternfly/react-core';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { DemoViewer } from '../components/DemoViewer';
import { FeaturesTable } from '../components/FeaturesTable';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { useApp } from '../lib/context';
import { buildSuggestIssueUrl, loadTrackPage } from '../lib/data';
import {
  filterDemosForAudiences,
  filterLabsForAudiences,
  filterQuestionsForSegment,
  filterRegulations,
  getRegionsForSegment,
  isEffectiveSegment,
  resolveAudienceBlocks,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function TrackPage() {
  const { trackId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { meta, catalog, filters, setRegion, toggleAudience, buildHref } = useApp();

  const [track, setTrack] = useState<BuiltTrackPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTabByQ, setActiveTabByQ] = useState<Record<string, number>>({});

  const expandedSlug = searchParams.get('q') ?? '';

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
  const availableRegions = getRegionsForSegment(track.regulations, effectiveSeg);
  const applicableRegulations = filterRegulations(track.regulations, effectiveSeg, filters.region);
  const trackSegmentNote = effectiveSeg ? track.segment_notes?.[effectiveSeg] : undefined;

  // Collect all labs for side panel "Go deeper": track labs + visible questions' labs
  const allLabsMap = new Map<string, BuiltTrackPage['labs'][number]>();
  for (const l of track.labs) allLabsMap.set(l.key, l);
  for (const q of visibleQuestions) for (const l of q.labs) allLabsMap.set(l.key, l);
  const goDeeperLabs = filterLabsForAudiences([...allLabsMap.values()], filters.audiences);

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

  const toggleQuestion = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (expandedSlug === slug) next.delete('q');
    else next.set('q', slug);
    setSearchParams(next, { replace: true });
  };

  const suggestUrl = buildSuggestIssueUrl(meta, 'add-question.yml', {
    segment: segObj?.name,
    track: track.name,
  });

  // Collect all gaps (track + capabilities)
  const allGapsMap = new Map<string, BuiltTrackPage['gaps'][number]>();
  for (const g of track.gaps) allGapsMap.set(g.id, g);
  for (const q of visibleQuestions) for (const g of q.gaps) allGapsMap.set(g.id, g);
  const allGaps = [...allGapsMap.values()];

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Breadcrumb>
                <BreadcrumbItem>
                  <Link to={buildHref('/tracks')}>{strings.nav.tracks}</Link>
                </BreadcrumbItem>
                {segObj && (
                  <BreadcrumbItem>
                    <Link to={buildHref('/tracks')}>{segObj.name}</Link>
                  </BreadcrumbItem>
                )}
                <BreadcrumbItem isActive>{track.name}</BreadcrumbItem>
              </Breadcrumb>
            </StackItem>

            <StackItem>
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
            </StackItem>

            {(trackSegmentNote || applicableRegulations.length > 0) && (
              <StackItem>
                <Alert isInline variant="info" title={segObj?.name ?? ''}>
                  <Stack hasGutter>
                    {trackSegmentNote && (
                      <StackItem>
                        <MarkdownText text={trackSegmentNote} />
                      </StackItem>
                    )}
                    {availableRegions.length > 0 && (
                      <StackItem>
                        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsMd' }} flexWrap={{ default: 'wrap' }}>
                          <FlexItem>
                            <strong>{strings.trackPage.segmentRegulations}:</strong>
                          </FlexItem>
                          <FlexItem>
                            <FormSelect
                              aria-label={strings.trackPage.regionFilterLabel}
                              value={filters.region}
                              onChange={(_e, val) => setRegion(val)}
                            >
                              <FormSelectOption value="" label={strings.common.allRegions} />
                              {availableRegions.map((reg) => (
                                <FormSelectOption key={reg} value={reg} label={reg.toUpperCase()} />
                              ))}
                            </FormSelect>
                          </FlexItem>
                          <FlexItem>
                            <LabelGroup>
                              {applicableRegulations.map((r) => (
                                <Label
                                  key={r.id}
                                  color="blue"
                                  onClick={() => navigate(buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`))}
                                >
                                  {r.aliases?.[0] ?? r.name}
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
              <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                <FlexItem>
                  <strong>{strings.trackPage.talkingTo}:</strong>
                </FlexItem>
                <FlexItem>
                  <ToggleGroup aria-label={strings.trackPage.talkingTo}>
                    {catalog.audiences.map((aud) => (
                      <ToggleGroupItem
                        key={aud.id}
                        text={aud.name}
                        buttonId={`aud-${aud.id}`}
                        isSelected={filters.audiences.includes(aud.id)}
                        onChange={() => toggleAudience(aud.id)}
                      />
                    ))}
                  </ToggleGroup>
                </FlexItem>
              </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Sidebar hasGutter>
            <SidebarContent>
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

                <StackItem>
                  <Title headingLevel="h2" size="lg">
                    {strings.trackPage.stagesHeading}
                  </Title>
                  <div className="spk-stage-strip">
                    {catalog.vocab.stages.map((st) => {
                      const prods = stageProducts.get(st.key) ?? [];
                      const isLit = prods.length > 0;
                      return (
                        <Card
                          key={st.key}
                          isCompact
                          isFullHeight
                          className={isLit ? 'spk-stage-lit' : 'spk-stage-unlit'}
                        >
                          <CardTitle>{st.label}</CardTitle>
                          <CardBody>
                            {isLit ? (
                              <LabelGroup>
                                {prods.map((p) => (
                                  <Label key={p} isCompact color="blue">
                                    {p}
                                  </Label>
                                ))}
                              </LabelGroup>
                            ) : (
                              <small>{st.description}</small>
                            )}
                          </CardBody>
                        </Card>
                      );
                    })}
                  </div>
                </StackItem>

                <StackItem>
                  <Title headingLevel="h2" size="lg">
                    {strings.trackPage.questionsHeading}
                  </Title>
                  {visibleQuestions.length === 0 ? (
                    <Alert isInline variant="info" title={strings.trackPage.noQuestions} />
                  ) : (
                    <Accordion asDefinitionList={false} isBordered>
                      {visibleQuestions.map((q) => {
                        const isExpanded = expandedSlug === q.slug;
                        const activeTab = activeTabByQ[q.slug] ?? 0;
                        const qSegNote = effectiveSeg ? q.segment_notes?.[effectiveSeg] : undefined;
                        const audienceBlocks = resolveAudienceBlocks(q, filters.audiences, audienceMap);
                        const offeredDemos = filterDemosForAudiences(q.demos, filters.audiences, audienceMap);

                        // Group controls by framework
                        const controlsByFw = new Map<string, { fwName: string; items: typeof q.controls }>();
                        for (const ctrl of q.controls) {
                          if (!controlsByFw.has(ctrl.framework)) {
                            controlsByFw.set(ctrl.framework, { fwName: ctrl.framework_name, items: [] });
                          }
                          controlsByFw.get(ctrl.framework)!.items.push(ctrl);
                        }

                        return (
                          <AccordionItem key={q.id} isExpanded={isExpanded}>
                            <AccordionToggle
                              id={`q-toggle-${q.slug}`}
                              onClick={() => toggleQuestion(q.slug)}
                            >
                              {q.text}
                            </AccordionToggle>
                            <AccordionContent id={`q-content-${q.slug}`}>
                              <Stack hasGutter>
                                {qSegNote && (
                                  <StackItem>
                                    <Alert isInline variant="info" title={segObj?.name ?? ''}>
                                      <MarkdownText text={qSegNote} />
                                    </Alert>
                                  </StackItem>
                                )}

                                <StackItem>
                                  <Tabs
                                    activeKey={activeTab}
                                    onSelect={(_e, tabKey) =>
                                      setActiveTabByQ((prev) => ({ ...prev, [q.slug]: Number(tabKey) }))
                                    }
                                    aria-label={q.text}
                                  >
                                    <Tab eventKey={0} title={<TabTitleText>{strings.trackPage.tabs.answer}</TabTitleText>}>
                                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                                        <StackItem>
                                          <MarkdownText text={q.answer} />
                                        </StackItem>
                                        {q.why_they_ask && (
                                          <StackItem>
                                            <Content>
                                              <p>
                                                <strong>{strings.trackPage.whyTheyAsk}:</strong> {q.why_they_ask}
                                              </p>
                                            </Content>
                                          </StackItem>
                                        )}
                                        {q.say_it_like_this && (
                                          <StackItem>
                                            <div className="spk-callout">
                                              <Title headingLevel="h4" size="md">
                                                {strings.trackPage.sayItLikeThis}
                                              </Title>
                                              <MarkdownText text={q.say_it_like_this} />
                                            </div>
                                          </StackItem>
                                        )}
                                        <StackItem>
                                          <FeaturesTable features={q.features} />
                                        </StackItem>
                                        <StackItem>
                                          <OptionalBlocks node={q as unknown as Record<string, unknown>} />
                                        </StackItem>
                                        <StackItem>
                                          <NodeMetaBar
                                            file={q.file}
                                            owner={q.owner}
                                            status={q.status}
                                            reviewed={q.reviewed}
                                            stale={q.stale}
                                          />
                                        </StackItem>
                                      </Stack>
                                    </Tab>

                                    <Tab eventKey={1} title={<TabTitleText>{strings.trackPage.tabs.audience}</TabTitleText>}>
                                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                                        {audienceBlocks.length === 0 ? (
                                          <StackItem>
                                            <Content>
                                              <p>{strings.trackPage.noAudienceSelected}</p>
                                            </Content>
                                            <MarkdownText text={q.answer} />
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
                                                  <Stack hasGutter>
                                                    <StackItem>
                                                      <Content>
                                                        <p>
                                                          <strong>{strings.trackPage.caresAbout}:</strong>{' '}
                                                          {blk.audience.cares_about.join(' · ')}
                                                        </p>
                                                      </Content>
                                                    </StackItem>
                                                    {blk.mode === 'override' && blk.overrideText && (
                                                      <StackItem>
                                                        <MarkdownText text={blk.overrideText} />
                                                      </StackItem>
                                                    )}
                                                    {blk.mode === 'outcomes' && blk.outcomes && (
                                                      <StackItem>
                                                        <Stack hasGutter>
                                                          {blk.outcomes.map((o) => (
                                                            <StackItem key={o.capabilityName}>
                                                              <Title headingLevel="h4" size="md">
                                                                {o.capabilityName}
                                                              </Title>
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
                                                      </StackItem>
                                                    )}
                                                    {blk.mode === 'default' && blk.defaultAnswer && (
                                                      <StackItem>
                                                        <MarkdownText text={blk.defaultAnswer} />
                                                      </StackItem>
                                                    )}
                                                    {blk.mode === 'practitioner' && (
                                                      <>
                                                        <StackItem>
                                                          <MarkdownText text={blk.defaultAnswer ?? ''} />
                                                        </StackItem>
                                                        <StackItem>
                                                          <FeaturesTable features={q.features} />
                                                        </StackItem>
                                                        {blk.firstDemo && (
                                                          <StackItem>
                                                            <Button
                                                              variant="secondary"
                                                              component={(props) => (
                                                                <Link {...props} to={buildHref(`/demo/${blk.firstDemo!.id}`)} />
                                                              )}
                                                            >
                                                              {strings.common.showIt}: {blk.firstDemo.title}
                                                            </Button>
                                                          </StackItem>
                                                        )}
                                                      </>
                                                    )}
                                                  </Stack>
                                                </CardBody>
                                              </Card>
                                            </StackItem>
                                          ))
                                        )}
                                      </Stack>
                                    </Tab>

                                    <Tab eventKey={2} title={<TabTitleText>{strings.trackPage.tabs.showIt}</TabTitleText>}>
                                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                                        {offeredDemos.length === 0 ? (
                                          <StackItem>
                                            <EmptyState titleText={strings.trackPage.noDemosTitle} headingLevel="h4">
                                              <EmptyStateBody>{strings.trackPage.noDemosBody}</EmptyStateBody>
                                              <EmptyStateFooter>
                                                <EmptyStateActions>
                                                  <Button
                                                    variant="secondary"
                                                    component={(props) => (
                                                      <Link {...props} to={buildHref('/contribute')} />
                                                    )}
                                                  >
                                                    {strings.trackPage.contributeLink}
                                                  </Button>
                                                </EmptyStateActions>
                                              </EmptyStateFooter>
                                            </EmptyState>
                                          </StackItem>
                                        ) : (
                                          offeredDemos.map((demo) => (
                                            <StackItem key={demo.id}>
                                              <DemoViewer demo={demo} />
                                            </StackItem>
                                          ))
                                        )}
                                      </Stack>
                                    </Tab>

                                    <Tab eventKey={3} title={<TabTitleText>{strings.trackPage.tabs.frameworks}</TabTitleText>}>
                                      <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                                        {controlsByFw.size === 0 ? (
                                          <StackItem>
                                            <Content>
                                              <p>{strings.trackPage.frameworksNone}</p>
                                            </Content>
                                          </StackItem>
                                        ) : (
                                          [...controlsByFw.entries()].map(([fwId, group]) => (
                                            <StackItem key={fwId}>
                                              <Title headingLevel="h4" size="md">
                                                <Link to={buildHref(`/framework/${fwId}`)}>{group.fwName}</Link>
                                              </Title>
                                              <LabelGroup>
                                                {group.items.map((ctrl) => (
                                                  <Tooltip
                                                    key={ctrl.id}
                                                    content={`${ctrl.title} (${resolutionLabels.get(ctrl.resolution) ?? ctrl.resolution})`}
                                                  >
                                                    <Label
                                                      variant="outline"
                                                      onClick={() =>
                                                        navigate(
                                                          buildHref(`/control/${ctrl.framework}/${encodeURIComponent(ctrl.key)}`),
                                                        )
                                                      }
                                                    >
                                                      {ctrl.key}
                                                    </Label>
                                                  </Tooltip>
                                                ))}
                                              </LabelGroup>
                                            </StackItem>
                                          ))
                                        )}
                                        {applicableRegulations.length > 0 && (
                                          <StackItem>
                                            <Title headingLevel="h4" size="md">
                                              {strings.trackPage.segmentRegulations}
                                            </Title>
                                            <LabelGroup>
                                              {applicableRegulations.map((r) => (
                                                <Label
                                                  key={r.id}
                                                  color="blue"
                                                  onClick={() =>
                                                    navigate(buildHref(`/regulation/${r.region}/${r.id.split('/')[1]}`))
                                                  }
                                                >
                                                  {r.name}
                                                </Label>
                                              ))}
                                            </LabelGroup>
                                          </StackItem>
                                        )}
                                      </Stack>
                                    </Tab>
                                  </Tabs>
                                </StackItem>
                              </Stack>
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                </StackItem>

                {track.discovery && track.discovery.length > 0 && (
                  <StackItem>
                    <Card>
                      <CardTitle>{strings.trackPage.discoveryHeading}</CardTitle>
                      <CardBody>
                        <List>
                          {track.discovery.map((d, idx) => (
                            <ListItem key={idx}>
                              <strong>{strings.trackPage.discoveryAsk}:</strong> {d.ask}
                              <br />
                              <strong>{strings.trackPage.discoveryListenFor}:</strong> {d.listen_for}
                              {d.leads_to.length > 0 && (
                                <>
                                  <br />
                                  <strong>{strings.trackPage.discoveryLeadsTo}:</strong>{' '}
                                  {d.leads_to.map((qid, j) => {
                                    const [t, s] = qid.split('/');
                                    return (
                                      <span key={qid}>
                                        {j > 0 ? ', ' : ''}
                                        <Link to={buildHref(`/track/${t}`, { q: s })}>{s}</Link>
                                      </span>
                                    );
                                  })}
                                </>
                              )}
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                {track.objections && track.objections.length > 0 && (
                  <StackItem>
                    <Card>
                      <CardTitle>{strings.trackPage.objectionsHeading}</CardTitle>
                      <CardBody>
                        <List>
                          {track.objections
                            .filter(
                              (o) =>
                                filters.audiences.length === 0 ||
                                o.audiences.some((a) => filters.audiences.includes(a)),
                            )
                            .map((o, idx) => (
                              <ListItem key={idx}>
                                <strong>{strings.trackPage.objectionsTheySay}:</strong> &ldquo;{o.they_say}&rdquo;
                                <br />
                                <strong>{strings.trackPage.objectionsReply}:</strong> {o.reply}
                              </ListItem>
                            ))}
                        </List>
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
                              {g.mitigation && ` ${g.mitigation}`}
                              {` (${strings.blocks.whoDoesIt}: ${g.who_does_it})`}
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                <StackItem>
                  <OptionalBlocks node={track as unknown as Record<string, unknown>} />
                </StackItem>
              </Stack>
            </SidebarContent>

            <SidebarPanel variant="sticky" className="spk-sidebar-panel">
              <Stack hasGutter>
                <StackItem>
                  <Button
                    variant="primary"
                    isBlock
                    component={(props) => <Link {...props} to={buildHref(`/prep/${track.id}`)} />}
                  >
                    {strings.trackPage.buildPrepSheet}
                  </Button>
                </StackItem>
                <StackItem>
                  {suggestUrl ? (
                    <Button
                      variant="secondary"
                      isBlock
                      component="a"
                      href={suggestUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {strings.trackPage.suggestQuestion}
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      isBlock
                      component={(props) => <Link {...props} to={buildHref('/contribute')} />}
                    >
                      {strings.trackPage.suggestQuestion}
                    </Button>
                  )}
                </StackItem>

                {goDeeperLabs.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.trackPage.goDeeper}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {goDeeperLabs.map((lab) => (
                            <ListItem key={lab.key}>
                              <a href={lab.url} target="_blank" rel="noopener noreferrer">
                                {lab.title}
                              </a>{' '}
                              <Label isCompact color={lab.lab_status === 'ready' ? 'green' : 'grey'}>
                                {strings.enums.labStatus[lab.lab_status]}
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
                          {track.resources.map((res) => (
                            <ListItem key={res.id}>
                              <a href={res.url} target="_blank" rel="noopener noreferrer">
                                {res.title}
                              </a>
                              <br />
                              <small>{res.read_this_if}</small>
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
                      <List isPlain>
                        {catalog.vocab.maturity.map((m) => (
                          <ListItem key={m.key}>
                            <MaturityLabel maturityKey={m.key} /> {m.guidance}
                          </ListItem>
                        ))}
                      </List>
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
