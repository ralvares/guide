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
  CardFooter,
  CardTitle,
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
  SearchInput,
  Spinner,
  Stack,
  StackItem,
  Tab,
  Tabs,
  TabTitleText,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { ComplianceBlueprint } from '../components/ComplianceBlueprint';
import { DemoViewer } from '../components/DemoViewer';
import { FeaturesTable } from '../components/FeaturesTable';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { SolutionLayersCard } from '../components/SolutionLayersCard';
import { useApp } from '../lib/context';
import {
  loadCapabilityPage,
  loadDemoPage,
  loadMarkdownPage,
  loadProductPage,
  loadResources,
} from '../lib/data';
import { strings } from '../strings';
import type {
  BuiltCapabilityPage,
  BuiltDemoPage,
  BuiltMarkdownPage,
  BuiltProductPage,
  BuiltResources,
} from '../types/generated';

export function CapabilityDetailPage() {
  const { id = '' } = useParams();
  const { buildHref } = useApp();
  const navigate = useNavigate();
  const [cap, setCap] = useState<BuiltCapabilityPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadCapabilityPage(id)
      .then((d) => {
        if (active) {
          setCap(d);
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
  }, [id]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !cap) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <PageSection className="spk-page-canvas">
      <div className="spk-container">
        <Stack hasGutter>
          <StackItem>
            <BackNavBar parentPath="/tracks" parentLabel={strings.nav.tracks} currentLabel={cap.name} />
          </StackItem>
          <StackItem>
            <Card>
              <CardBody>
                <Title headingLevel="h1" size="2xl">
                  {cap.name}
                </Title>
                <MarkdownText text={cap.concept} />
                <NodeMetaBar
                  file={cap.file}
                  owner={cap.owner}
                  status={cap.status}
                  reviewed={cap.reviewed}
                  stale={cap.stale}
                />
              </CardBody>
            </Card>
          </StackItem>

          {cap.solution_layers && (
            <StackItem>
              <SolutionLayersCard layers={cap.solution_layers} deliveryMode={cap.delivery_mode} compact={false} />
            </StackItem>
          )}

          {cap.features.length > 0 && (
            <StackItem>
              <FeaturesTable features={cap.features} />
            </StackItem>
          )}

        {cap.outcomes && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.prepSheet.audienceFramingHeading}</CardTitle>
              <CardBody>
                <DescriptionList isCompact isHorizontal>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{strings.trackPage.outcomes.risk}</DescriptionListTerm>
                    <DescriptionListDescription>{cap.outcomes.risk}</DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{strings.trackPage.outcomes.metric}</DescriptionListTerm>
                    <DescriptionListDescription>{cap.outcomes.metric}</DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{strings.trackPage.outcomes.effort}</DescriptionListTerm>
                    <DescriptionListDescription>{cap.outcomes.effort}</DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{strings.trackPage.outcomes.money}</DescriptionListTerm>
                    <DescriptionListDescription>{cap.outcomes.money}</DescriptionListDescription>
                  </DescriptionListGroup>
                </DescriptionList>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {cap.hub_details.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.trackPage.tabs.frameworks}</CardTitle>
              <CardBody>
                <Stack hasGutter>
                  {cap.hub_details.map((h) => (
                    <StackItem key={h.id}>
                      <Title headingLevel="h3" size="md">
                        {h.name}
                      </Title>
                      {h.coverage_note && (
                        <div className="spk-analogy-box" style={{ marginBlock: 'var(--pf-t--global--spacer--xs)' }}>
                          <small>{h.coverage_note}</small>
                        </div>
                      )}
                      {h.compliance_blueprint && (
                        <ComplianceBlueprint blueprint={h.compliance_blueprint} mode="companions" />
                      )}
                      <div style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                        <LabelGroup numLabels={10}>
                          {h.controls.map((c) => (
                            <Label
                              key={c.id}
                              variant="outline"
                              onClick={() => navigate(buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`))}
                            >
                              {c.framework_name} {c.key}
                            </Label>
                          ))}
                        </LabelGroup>
                      </div>
                    </StackItem>
                  ))}
                </Stack>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {cap.mitigates_details.length > 0 && (
          <StackItem>
            <LabelGroup>
              {cap.mitigates_details.map((m) => (
                <Label
                  key={m.id}
                  color="purple"
                  href={m.url}
                  isCompact
                >
                  {m.id}: {m.name}
                </Label>
              ))}
            </LabelGroup>
          </StackItem>
        )}

        {cap.gaps.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.trackPage.gapsHeading}</CardTitle>
              <CardBody>
                <List>
                  {cap.gaps.map((g) => (
                    <ListItem key={g.id}>
                      <strong>{g.name}:</strong> {g.statement}
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {cap.labs.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.blocks.labs}</CardTitle>
              <CardBody>
                <List>
                  {cap.labs.map((l) => (
                    <ListItem key={l.key}>
                      <Link to={buildHref(`/lab/${l.key}`)}>
                        {l.title}
                      </Link>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {cap.demos.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.search.groups.demos}
            </Title>
            {cap.demos.map((d) => (
              <DemoViewer key={d.id} demo={d} />
            ))}
          </StackItem>
        )}

        {cap.questions.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.trackPage.questionsHeading}</CardTitle>
              <CardBody>
                <List>
                  {cap.questions.map((q) => (
                    <ListItem key={q.id}>
                      <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>{q.text}</Link>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {cap.news.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.today.pulseHeading}</CardTitle>
              <CardBody>
                <List>
                  {cap.news.map((n) => (
                    <ListItem key={n.id}>
                      <Link to={buildHref(`/news/${n.id}`)}>{n.title}</Link> ({n.date})
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <OptionalBlocks node={cap as unknown as Record<string, unknown>} />
        </StackItem>
        </Stack>
      </div>
    </PageSection>
  );
}

const HIGHLIGHT_KIND_COLOR: Record<string, 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'grey'> = {
  new: 'blue',
  enhanced: 'green',
  security: 'purple',
  'tech-preview': 'orange',
  'dev-preview': 'orange',
  deprecated: 'red',
  removed: 'red',
};

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { buildHref } = useApp();
  const [prod, setProd] = useState<BuiltProductPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<number>(() => (searchParams.get('tab') === 'whats-new' ? 4 : 0));
  const [selectedVersion, setSelectedVersion] = useState<string>(() => searchParams.get('v') ?? '');
  const [expandedQ, setExpandedQ] = useState('');

  const tabParam = searchParams.get('tab');
  const versionParam = searchParams.get('v') ?? '';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveTab(searchParams.get('tab') === 'whats-new' ? 4 : 0);
    setSelectedVersion(searchParams.get('v') ?? '');
    setExpandedQ('');
    loadProductPage(id)
      .then((d) => {
        if (active) {
          setProd(d);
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
  }, [id]);

  useEffect(() => {
    if (tabParam === 'whats-new') {
      setActiveTab(4);
      if (versionParam) setSelectedVersion(versionParam);
    }
  }, [tabParam, versionParam]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !prod) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const tracks = prod.tracks ?? [];
  const questions = prod.questions ?? [];
  const includedOps = prod.included_operators ?? [];
  const releases = prod.releases ?? [];
  const effectiveTab = activeTab === 4 && releases.length === 0 ? 0 : activeTab;
  const activeRelease = releases.find((r) => r.version === selectedVersion) ?? releases[0];

  const handleTabSelect = (key: number) => {
    setActiveTab(key);
    const next = new URLSearchParams(searchParams);
    if (key === 4) {
      next.set('tab', 'whats-new');
    } else {
      next.delete('tab');
      next.delete('v');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/portfolio" parentLabel={strings.nav.portfolio} currentLabel={prod.name} />
            </StackItem>
            <StackItem>
              <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                <FlexItem>
                  <Title headingLevel="h1" size="2xl">
                    {prod.name} ({prod.short})
                  </Title>
                </FlexItem>
                {prod.tier && (
                  <FlexItem>
                    <Label color={prod.tier === 'core-platform' ? 'blue' : prod.tier === 'included-operator' ? 'green' : 'orange'}>
                      {strings.portfolioPage.tiers[prod.tier]}
                    </Label>
                  </FlexItem>
                )}
              </Flex>
              <MarkdownText text={prod.summary} />
              <Content>
                <p>
                  <a href={prod.docs} target="_blank" rel="noopener noreferrer">
                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                  </a>
                </p>
              </Content>
              <NodeMetaBar
                file={prod.file}
                status={prod.status}
                reviewed={prod.reviewed}
                stale={prod.stale}
              />
            </StackItem>
            <StackItem>
              <Tabs activeKey={effectiveTab} onSelect={(_e, k) => handleTabSelect(Number(k))} aria-label={prod.name}>
                <Tab
                  eventKey={0}
                  tabContentId="prod-tab-0"
                  title={<TabTitleText>{strings.nav.tracks} & {strings.search.groups.questions} ({questions.length})</TabTitleText>}
                />
                {releases.length > 0 && (
                  <Tab
                    eventKey={4}
                    tabContentId="prod-tab-4"
                    title={
                      <TabTitleText>
                        {strings.portfolioPage.whatsNewTab} (v{releases[0].version})
                      </TabTitleText>
                    }
                  />
                )}
                <Tab
                  eventKey={1}
                  tabContentId="prod-tab-1"
                  title={<TabTitleText>{strings.trackPage.featuresTable.feature}s ({prod.features.length})</TabTitleText>}
                />
                {includedOps.length > 0 && (
                  <Tab
                    eventKey={2}
                    tabContentId="prod-tab-2"
                    title={<TabTitleText>{strings.portfolioPage.tiers['included-operator']} ({includedOps.length})</TabTitleText>}
                  />
                )}
                <Tab
                  eventKey={3}
                  tabContentId="prod-tab-3"
                  title={<TabTitleText>{strings.search.groups.capabilities} ({prod.capabilities.length})</TabTitleText>}
                />
              </Tabs>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <div id="prod-tab-0" role="tabpanel" hidden={effectiveTab !== 0}>
            {effectiveTab === 0 && (
              <Stack hasGutter>
                {tracks.length > 0 && (
                  <StackItem>
                    <Title headingLevel="h2" size="xl" style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                      {strings.nav.tracks} ({tracks.length})
                    </Title>
                    <Gallery hasGutter minWidths={{ default: '280px' }}>
                      {tracks.map((t) => (
                        <GalleryItem key={t.id}>
                          <Card isCompact isFullHeight className="spk-hero-card">
                            <CardTitle>
                              <Link to={buildHref(`/track/${t.id}`)}>{t.name}</Link>
                            </CardTitle>
                            <CardBody>
                              <small>&ldquo;{t.quote}&rdquo;</small>
                            </CardBody>
                            <CardFooter>
                              <Label color="blue" isCompact>
                                {t.question_count} {t.question_count === 1 ? strings.tracks.questionCountSingular : strings.tracks.questionsCountSuffix}
                              </Label>
                            </CardFooter>
                          </Card>
                        </GalleryItem>
                      ))}
                    </Gallery>
                  </StackItem>
                )}

                <StackItem>
                  <Title headingLevel="h2" size="xl" style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                    {strings.trackPage.questionsHeading} ({questions.length})
                  </Title>
                  {questions.length === 0 ? (
                    <Alert isInline variant="info" title={strings.common.noItems} />
                  ) : (
                    <Accordion asDefinitionList={false} isBordered displaySize="lg">
                      {questions.map((q) => {
                        const isOpen = expandedQ === q.id;
                        return (
                          <AccordionItem key={q.id} isExpanded={isOpen}>
                            <AccordionToggle
                              id={`prod-q-${q.id.replace(/[^a-z0-9-]/gi, '-')}`}
                              onClick={() => setExpandedQ(isOpen ? '' : q.id)}
                            >
                              <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }} spaceItems={{ default: 'spaceItemsSm' }}>
                                <FlexItem>{q.text}</FlexItem>
                                <FlexItem>
                                  <Label isCompact variant="outline">
                                    {q.track_name}
                                  </Label>
                                </FlexItem>
                              </Flex>
                            </AccordionToggle>
                            <AccordionContent>
                              {isOpen && (
                                <Stack hasGutter>
                                  {q.product_features && q.product_features.length > 0 && (
                                    <StackItem>
                                      <Card isCompact>
                                        <CardTitle>
                                          {strings.trackPage.customerStack.productSpecificHeading}: {prod.name}
                                        </CardTitle>
                                        <CardBody>
                                          <List isPlain>
                                            {q.product_features.map((pf) => (
                                              <ListItem key={pf.id} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                                <div>
                                                  <strong>{pf.name}</strong> <MaturityLabel maturityKey={pf.maturity} />
                                                </div>
                                                <div>
                                                  {pf.summary}{' '}
                                                  <a href={pf.docs_url} target="_blank" rel="noopener noreferrer" aria-label={pf.name}>
                                                    <ExternalLinkAltIcon />
                                                  </a>
                                                </div>
                                              </ListItem>
                                            ))}
                                          </List>
                                        </CardBody>
                                      </Card>
                                    </StackItem>
                                  )}
                                  {q.say_it_like_this && (
                                    <StackItem>
                                      <div className="spk-callout">
                                        <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                      </div>
                                    </StackItem>
                                  )}
                                  {q.companion_products && q.companion_products.length > 0 && (
                                    <StackItem>
                                      <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                                        <FlexItem>
                                          <small>
                                            <strong>{strings.trackPage.customerStack.oftenPairedWith}:</strong>
                                          </small>
                                        </FlexItem>
                                        <FlexItem>
                                          <LabelGroup numLabels={10}>
                                            {q.companion_products.map((cp) => (
                                              <Label
                                                key={cp.id}
                                                isCompact
                                                variant="outline"
                                                color={cp.tier === 'core-platform' ? 'blue' : cp.tier === 'included-operator' ? 'green' : 'orange'}
                                                onClick={() => navigate(buildHref(`/product/${cp.id}`))}
                                              >
                                                {cp.name} ({cp.short})
                                              </Label>
                                            ))}
                                          </LabelGroup>
                                        </FlexItem>
                                      </Flex>
                                    </StackItem>
                                  )}
                                  <StackItem>
                                    <Button
                                      variant="link"
                                      isInline
                                      component={(props) => <Link {...props} to={buildHref(`/track/${q.track}`, { q: q.slug })} />}
                                    >
                                      {strings.common.openFullAnswer} →
                                    </Button>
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

          <div id="prod-tab-1" role="tabpanel" hidden={effectiveTab !== 1}>
            {effectiveTab === 1 && (
              <Stack hasGutter>
                <StackItem>
                  <FeaturesTable features={prod.features} />
                </StackItem>
                <StackItem>
                  <OptionalBlocks node={prod as unknown as Record<string, unknown>} />
                </StackItem>
              </Stack>
            )}
          </div>

          {includedOps.length > 0 && (
            <div id="prod-tab-2" role="tabpanel" hidden={effectiveTab !== 2}>
              {effectiveTab === 2 && (
                <Gallery hasGutter minWidths={{ default: '300px' }}>
                  {includedOps.map((op) => (
                    <GalleryItem key={op.id}>
                      <Card isCompact isFullHeight>
                        <CardTitle>
                          <Link to={buildHref(`/product/${op.id}`)}>{op.name}</Link>{' '}
                          <Label isCompact color="green">
                            {op.short}
                          </Label>
                        </CardTitle>
                        <CardBody>
                          <p>{op.summary}</p>
                        </CardBody>
                        <CardFooter>
                          <Link to={buildHref(`/product/${op.id}`)}>
                            {op.feature_count} {strings.portfolioPage.featuresSuffix} →
                          </Link>
                        </CardFooter>
                      </Card>
                    </GalleryItem>
                  ))}
                </Gallery>
              )}
            </div>
          )}

          <div id="prod-tab-3" role="tabpanel" hidden={effectiveTab !== 3}>
            {effectiveTab === 3 && (
              <Card>
                <CardTitle>{strings.search.groups.capabilities}</CardTitle>
                <CardBody>
                  <List>
                    {prod.capabilities.map((c) => (
                      <ListItem key={c.id}>
                        <Link to={buildHref(`/capability/${c.id}`)}>{c.name}</Link>
                      </ListItem>
                    ))}
                  </List>
                </CardBody>
              </Card>
            )}
          </div>

          {releases.length > 0 && activeRelease && (
            <div id="prod-tab-4" role="tabpanel" hidden={effectiveTab !== 4}>
              {effectiveTab === 4 && (
                <Stack hasGutter>
                  <StackItem>
                    <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                      <FlexItem>
                        <strong>{strings.portfolioPage.releaseVersionLabel}:</strong>
                      </FlexItem>
                      {releases.map((rel) => {
                        const isSelected = rel.version === activeRelease.version;
                        return (
                          <FlexItem key={rel.version}>
                            <Button
                              size="sm"
                              variant={isSelected ? 'primary' : 'secondary'}
                              onClick={() => setSelectedVersion(rel.version)}
                            >
                              v{rel.version} · {strings.portfolioPage.releaseStatus[rel.status]}
                            </Button>
                          </FlexItem>
                        );
                      })}
                    </Flex>
                  </StackItem>

                  <StackItem>
                    <Card className="spk-hero-card">
                      <CardTitle>
                        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }} spaceItems={{ default: 'spaceItemsSm' }}>
                          <FlexItem>
                            {prod.name} {activeRelease.version}
                          </FlexItem>
                          <FlexItem>
                            <LabelGroup numLabels={4}>
                              <Label color={activeRelease.status === 'current' ? 'blue' : activeRelease.status === 'eus' ? 'green' : 'grey'}>
                                {strings.portfolioPage.releaseStatus[activeRelease.status]}
                              </Label>
                              {activeRelease.released && (
                                <Label variant="outline">{activeRelease.released}</Label>
                              )}
                            </LabelGroup>
                          </FlexItem>
                        </Flex>
                      </CardTitle>
                      <CardBody>
                        <Stack hasGutter>
                          <StackItem>
                            <div className="spk-callout">
                              <strong>{activeRelease.headline}</strong>
                            </div>
                          </StackItem>
                          <StackItem>
                            <MarkdownText text={activeRelease.summary} />
                          </StackItem>
                        </Stack>
                      </CardBody>
                      <CardFooter>
                        <a href={activeRelease.release_notes_url} target="_blank" rel="noopener noreferrer">
                          {strings.portfolioPage.officialReleaseNotes} (v{activeRelease.version}) <ExternalLinkAltIcon />
                        </a>
                      </CardFooter>
                    </Card>
                  </StackItem>

                  {activeRelease.highlights.map((hl, idx) => (
                    <StackItem key={idx}>
                      <Card>
                        <CardTitle>
                          <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }} spaceItems={{ default: 'spaceItemsSm' }}>
                            <FlexItem>{hl.title}</FlexItem>
                            <FlexItem>
                              <Label isCompact color={HIGHLIGHT_KIND_COLOR[hl.kind] ?? 'blue'}>
                                {strings.portfolioPage.highlightKind[hl.kind]}
                              </Label>
                            </FlexItem>
                          </Flex>
                        </CardTitle>
                        <CardBody>
                          <Stack hasGutter>
                            <StackItem>
                              <strong>{strings.portfolioPage.whatChangedLabel}:</strong>
                              <MarkdownText text={hl.what_changed} />
                            </StackItem>
                            <StackItem>
                              <div className="spk-analogy-box">
                                <strong>{strings.portfolioPage.whyItMattersLabel}:</strong>
                                <MarkdownText text={hl.why_it_matters} />
                              </div>
                            </StackItem>
                          </Stack>
                        </CardBody>
                        <CardFooter>
                          <a href={hl.source} target="_blank" rel="noopener noreferrer">
                            {strings.search.officialDocs} <ExternalLinkAltIcon />
                          </a>
                        </CardFooter>
                      </Card>
                    </StackItem>
                  ))}

                  {activeRelease.deprecations && activeRelease.deprecations.length > 0 && (
                    <StackItem>
                      <Alert isInline variant="warning" title={strings.portfolioPage.deprecationsHeading}>
                        <Table variant="compact" aria-label={strings.portfolioPage.deprecationsHeading}>
                          <Thead>
                            <Tr>
                              <Th>{strings.portfolioPage.depItem}</Th>
                              <Th>{strings.portfolioPage.depImpact}</Th>
                              <Th>{strings.portfolioPage.depReplacement}</Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {activeRelease.deprecations.map((dep, idx) => (
                              <Tr key={idx}>
                                <Td dataLabel={strings.portfolioPage.depItem}><strong>{dep.item}</strong></Td>
                                <Td dataLabel={strings.portfolioPage.depImpact}>{dep.impact}</Td>
                                <Td dataLabel={strings.portfolioPage.depReplacement}>{dep.replacement}</Td>
                              </Tr>
                            ))}
                          </Tbody>
                        </Table>
                      </Alert>
                    </StackItem>
                  )}
                </Stack>
              )}
            </div>
          )}
        </div>
      </PageSection>
    </>
  );
}

export function FeatureDetailPage() {
  const { product = '', feature = '' } = useParams();
  const { catalog, buildHref } = useApp();
  const [prod, setProd] = useState<BuiltProductPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadProductPage(product)
      .then((d) => {
        if (active) {
          setProd(d);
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
  }, [product]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  const fullId = `${product}/${feature}`;
  const feat = prod?.features.find((f) => f.id === fullId);
  if (error || !prod || !feat) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const stageLabels = new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label]));
  const usingCaps = prod.capabilities.filter((c) => c.features.includes(feat.id));

  return (
    <PageSection className="spk-page-canvas">
      <div className="spk-container">
        <Stack hasGutter>
          <StackItem>
            <Breadcrumb>
              <BreadcrumbItem>
                <Link to={buildHref(`/product/${prod.id}`)}>{prod.name}</Link>
              </BreadcrumbItem>
              <BreadcrumbItem isActive>{feat.name}</BreadcrumbItem>
            </Breadcrumb>
          </StackItem>
          <StackItem>
            <Card>
              <CardBody>
                <Title headingLevel="h1" size="2xl">
                  {feat.name}
                </Title>
                <LabelGroup>
                  <MaturityLabel maturityKey={feat.maturity} support={feat.support} />
                  {feat.since && <Label variant="outline">{feat.since}</Label>}
                  {feat.stages.map((s) => (
                    <Label key={s} color="blue" isCompact>
                      {stageLabels.get(s) ?? s}
                    </Label>
                  ))}
                </LabelGroup>
                <MarkdownText text={feat.summary} />
                <Content>
                  <p>
                    <a href={feat.docs_url} target="_blank" rel="noopener noreferrer">
                      {strings.search.officialDocs} <ExternalLinkAltIcon />
                    </a>
                  </p>
                </Content>
                <NodeMetaBar
                  file={feat.file}
                  owner={feat.owner}
                  status={feat.status}
                  reviewed={feat.reviewed}
                  stale={feat.stale}
                />
              </CardBody>
            </Card>
          </StackItem>

        {usingCaps.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.search.groups.capabilities}</CardTitle>
              <CardBody>
                <List>
                  {usingCaps.map((c) => (
                    <ListItem key={c.id}>
                      <Link to={buildHref(`/capability/${c.id}`)}>{c.name}</Link>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <OptionalBlocks node={feat as unknown as Record<string, unknown>} />
        </StackItem>
        </Stack>
      </div>
    </PageSection>
  );
}

export function DemoDetailPage() {
  const { id = '' } = useParams();
  const [demo, setDemo] = useState<BuiltDemoPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadDemoPage(id)
      .then((d) => {
        if (active) {
          setDemo(d);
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
  }, [id]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !demo) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <PageSection className="spk-page-canvas">
      <div className="spk-container">
        <Stack hasGutter>
          <StackItem>
            <Title headingLevel="h1" size="2xl">
              {demo.title}
            </Title>
          </StackItem>
          <StackItem>
            <DemoViewer demo={demo} defaultRehearse showFullScreenLink={false} />
          </StackItem>
          <StackItem>
            <OptionalBlocks node={demo as unknown as Record<string, unknown>} />
          </StackItem>
        </Stack>
      </div>
    </PageSection>
  );
}

export function GlossaryPage() {
  const { term: activeTermId } = useParams();
  const { glossary, buildHref } = useApp();
  const [termFilter, setTermFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const filteredTerms = useMemo(() => {
    if (!glossary) return [];
    const q = termFilter.trim().toLowerCase();
    return glossary.terms.filter((t) => {
      if (categoryFilter && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        (t.analogy ?? '').toLowerCase().includes(q) ||
        (t.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [glossary, termFilter, categoryFilter]);

  useEffect(() => {
    if (!activeTermId || !glossary) return;
    const target = glossary.terms.find((t) => t.id === activeTermId);
    if (!target) return;
    const q = termFilter.trim().toLowerCase();
    const hiddenByCategory = Boolean(categoryFilter && target.category !== categoryFilter);
    const hiddenByQuery = Boolean(
      q &&
        !(
          target.term.toLowerCase().includes(q) ||
          target.definition.toLowerCase().includes(q) ||
          (target.analogy ?? '').toLowerCase().includes(q) ||
          (target.aliases ?? []).some((a) => a.toLowerCase().includes(q))
        ),
    );
    if (hiddenByCategory) setCategoryFilter('');
    if (hiddenByQuery) setTermFilter('');
    const timer = window.setTimeout(() => {
      document.getElementById(`glossary-${activeTermId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTermId, glossary]);

  if (!glossary) return null;

  const categories = ['fundamentals', 'platform', 'architecture', 'compliance'] as const;
  const hasCategories = glossary.terms.some((t) => Boolean(t.category));

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.glossaryPage.heading} ({filteredTerms.length})
              </Title>
              <Content>
                <p>{strings.glossaryPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Flex
                spaceItems={{ default: 'spaceItemsMd' }}
                alignItems={{ default: 'alignItemsCenter' }}
                flexWrap={{ default: 'wrap' }}
              >
                <FlexItem style={{ flex: '1 1 320px', maxWidth: '480px' }}>
                  <SearchInput
                    aria-label={strings.glossaryPage.filterPlaceholder}
                    placeholder={strings.glossaryPage.filterPlaceholder}
                    value={termFilter}
                    onChange={(_e, v) => setTermFilter(v)}
                    onClear={() => setTermFilter('')}
                  />
                </FlexItem>
                {hasCategories && (
                  <FlexItem>
                    <LabelGroup numLabels={10}>
                      <Label
                        color={!categoryFilter ? 'blue' : 'grey'}
                        onClick={() => setCategoryFilter('')}
                      >
                        {strings.glossaryPage.allCategories} ({glossary.terms.length})
                      </Label>
                      {categories.map((cat) => {
                        const cnt = glossary.terms.filter((t) => t.category === cat).length;
                        if (cnt === 0) return null;
                        return (
                          <Label
                            key={cat}
                            color={categoryFilter === cat ? 'blue' : 'grey'}
                            onClick={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
                          >
                            {strings.glossaryPage.categories[cat]} ({cnt})
                          </Label>
                        );
                      })}
                    </LabelGroup>
                  </FlexItem>
                )}
              </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {filteredTerms.length === 0 ? (
              <StackItem>
                <Alert isInline variant="info" title={strings.glossaryPage.noMatches} />
              </StackItem>
            ) : (
              filteredTerms.map((t) => (
                <StackItem key={t.id}>
                  <Card
                    id={`glossary-${t.id}`}
                    isCompact
                    isSelected={activeTermId === t.id}
                    className={activeTermId === t.id ? 'spk-hero-card' : undefined}
                  >
                    <CardTitle>
                      <Flex
                        justifyContent={{ default: 'justifyContentSpaceBetween' }}
                        alignItems={{ default: 'alignItemsCenter' }}
                        flexWrap={{ default: 'wrap' }}
                      >
                        <FlexItem>
                          <Link to={buildHref(`/glossary/${t.id}`)}>{t.term}</Link>
                        </FlexItem>
                        {t.category && (
                          <FlexItem>
                            <Label isCompact color={t.category === 'fundamentals' ? 'teal' : 'grey'}>
                              {strings.glossaryPage.categories[t.category]}
                            </Label>
                          </FlexItem>
                        )}
                      </Flex>
                    </CardTitle>
                    <CardBody>
                      <MarkdownText text={t.definition} highlightGlossary={false} />
                      {t.analogy && (
                        <div className="spk-analogy-box" style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                          <strong>{strings.practice.analogyLabel}:</strong> {t.analogy}
                        </div>
                      )}
                      {t.aliases && t.aliases.length > 0 && (
                        <Content>
                          <p>
                            <strong>{strings.glossaryPage.aliases}:</strong> {t.aliases.join(', ')}
                          </p>
                        </Content>
                      )}
                      {t.see_also && t.see_also.length > 0 && (
                        <Content>
                          <p>
                            <strong>{strings.glossaryPage.seeAlso}:</strong>{' '}
                            {t.see_also.map((sid, idx) => (
                              <span key={sid}>
                                {idx > 0 ? ', ' : ''}
                                <Link to={buildHref(`/glossary/${sid}`)}>{sid}</Link>
                              </span>
                            ))}
                          </p>
                        </Content>
                      )}
                      <NodeMetaBar
                        file={t.file}
                        owner={t.owner}
                        status={t.status}
                        reviewed={t.reviewed}
                        stale={t.stale}
                      />
                    </CardBody>
                  </Card>
                </StackItem>
              ))
            )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function ResourcesPage() {
  const { catalog } = useApp();
  const [data, setData] = useState<BuiltResources | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadResources()
      .then((d) => {
        if (active) {
          setData(d);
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
  }, []);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !data) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const kindLabels = new Map((catalog?.vocab.link_types ?? []).map((t) => [t.key, t.label]));
  const grouped = new Map<string, BuiltResources['resources']>();
  for (const r of data.resources) {
    if (!grouped.has(r.kind)) grouped.set(r.kind, []);
    grouped.get(r.kind)!.push(r);
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Title headingLevel="h1" size="2xl">
            {strings.resourcesPage.heading}
          </Title>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {[...grouped.entries()].map(([kind, items]) => (
          <StackItem key={kind}>
            <Card>
              <CardTitle>{kindLabels.get(kind) ?? kind}</CardTitle>
              <CardBody>
                <List>
                  {items.map((r) => (
                    <ListItem key={r.id}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        <strong>{r.title}</strong> <ExternalLinkAltIcon />
                      </a>
                      <div>
                        {strings.resourcesPage.readThisIf}: {r.read_this_if}
                      </div>
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        ))}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function MarkdownPage({ page }: { page: 'contribute' | 'journey' }) {
  const { buildHref } = useApp();
  const [doc, setDoc] = useState<BuiltMarkdownPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadMarkdownPage(page)
      .then((d) => {
        if (active) {
          setDoc(d);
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
  }, [page]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !doc) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Title headingLevel="h1" size="2xl">
            {doc.title}
          </Title>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {page === 'contribute' && (
          <StackItem>
            <Flex spaceItems={{ default: 'spaceItemsMd' }} flexWrap={{ default: 'wrap' }}>
              <FlexItem>
                <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/journey')} />}>
                  {strings.contributePage.howItWorksLink}
                </Button>
              </FlexItem>
              <FlexItem>
                <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/resources')} />}>
                  {strings.resourcesPage.heading}
                </Button>
              </FlexItem>
              {!window.__PREPKIT_OFFLINE_DATA__ && (
                <FlexItem>
                  <Button variant="link" component="a" href="./offline/security-kit-offline.zip">
                    {strings.contributePage.offlineZipLink}
                  </Button>
                </FlexItem>
              )}
            </Flex>
          </StackItem>
        )}
        <StackItem>
          <Card>
            <CardBody>
              <MarkdownText text={doc.markdown} highlightGlossary={false} />
            </CardBody>
          </Card>
        </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
