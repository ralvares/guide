import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionToggle,
  Alert,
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
import { Link, useParams, useSearchParams } from 'react-router';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { ComplianceBlueprint } from '../components/ComplianceBlueprint';
import { DemoViewer } from '../components/DemoViewer';
import { EvidenceProvenancePanel } from '../components/EvidenceProvenancePanel';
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
import { formatVersionLabel, shouldShowShort } from '../lib/resolution';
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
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
                <Stack hasGutter>
                  <StackItem>
                    <Title headingLevel="h1" size="2xl">
                      {cap.name}
                    </Title>
                    <NodeMetaBar
                      file={cap.file}
                      status={cap.status}
                      reviewed={cap.reviewed}
                      stale={cap.stale}
                    />
                  </StackItem>
                  <StackItem>
                    <div className="spk-why-box">
                      <div className="spk-step-label">{strings.labsPage.whyLabel}</div>
                      <div className="spk-prose">
                        <MarkdownText text={cap.concept} />
                      </div>
                      {cap.outcomes?.risk && (
                        <p className="spk-prose" style={{ marginTop: '6px', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                          <strong>{strings.trackPage.outcomes.risk}:</strong> {cap.outcomes.risk}
                        </p>
                      )}
                    </div>
                  </StackItem>
                </Stack>
              </CardBody>
            </Card>
          </StackItem>

          {cap.solution_layers && (
            <StackItem>
              <SolutionLayersCard layers={cap.solution_layers} deliveryMode={cap.delivery_mode} compact={false} />
            </StackItem>
          )}

          {cap.outcomes && (
            <StackItem>
              <Card isCompact>
                <CardTitle>{strings.prepSheet.audienceFramingHeading}</CardTitle>
                <CardBody>
                  <DescriptionList isCompact orientation={{ md: 'horizontal' }}>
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

          {cap.features.length > 0 && (
            <StackItem>
              <FeaturesTable features={cap.features} />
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
                      <Title headingLevel="h2" size="md">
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
                      {h.controls.length > 0 && (
                        <div style={{ marginTop: 'var(--pf-t--global--spacer--sm)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                          {h.controls.slice(0, 12).map((c, idx) => (
                            <span key={c.id}>
                              {idx > 0 ? ' · ' : ''}
                              <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                                {c.framework_name} {c.key}
                              </Link>
                            </span>
                          ))}
                          {h.controls.length > 12 && (
                            <span style={{ color: 'var(--pf-t--global--text--color--subtle)' }}>
                              {' '}· +{h.controls.length - 12} more
                            </span>
                          )}
                        </div>
                      )}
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
                  isCompact
                  render={({ className, content, componentRef }) => (
                    <a
                      ref={componentRef}
                      className={className}
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {content}
                    </a>
                  )}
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
  const { buildHref } = useApp();
  const [prod, setProd] = useState<BuiltProductPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<number>(() => (searchParams.get('tab') === 'whats-new' ? 4 : 0));
  const [selectedVersion, setSelectedVersion] = useState<string>(() => searchParams.get('v') ?? '');
  const [expandedQ, setExpandedQ] = useState('');
  const [prodQFilter, setProdQFilter] = useState('');

  const tabParam = searchParams.get('tab');
  const versionParam = searchParams.get('v') ?? '';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveTab(searchParams.get('tab') === 'whats-new' ? 4 : 0);
    setSelectedVersion(searchParams.get('v') ?? '');
    setExpandedQ('');
    setProdQFilter('');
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
    } else {
      setActiveTab((prev) => (prev === 4 ? 0 : prev));
      setSelectedVersion('');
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const tracks = prod.tracks ?? [];
  const questions = prod.questions ?? [];
  const filteredProdQuestions = prodQFilter.trim()
    ? questions.filter((q) => {
        const kw = prodQFilter.trim().toLowerCase();
        return (
          q.text.toLowerCase().includes(kw) ||
          q.track_name.toLowerCase().includes(kw) ||
          (q.say_it_like_this ?? '').toLowerCase().includes(kw)
        );
      })
    : questions;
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
                    {prod.name}
                    {shouldShowShort(prod.name, prod.short) ? ` (${prod.short})` : ''}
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
              <EvidenceProvenancePanel
                trustTier={prod.trust_tier}
                trustNote={prod.trust_note}
                evidence={prod.evidence}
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
                        {strings.portfolioPage.whatsNewTab} ({formatVersionLabel(releases[0].version)})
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
                    <Gallery hasGutter minWidths={{ default: '100%', sm: '280px' }}>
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
                              <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                {t.question_count} {t.question_count === 1 ? strings.tracks.questionCountSingular : strings.tracks.questionsCountSuffix}
                              </span>
                            </CardFooter>
                          </Card>
                        </GalleryItem>
                      ))}
                    </Gallery>
                  </StackItem>
                )}

                <StackItem>
                  <Flex
                    justifyContent={{ default: 'justifyContentSpaceBetween' }}
                    alignItems={{ default: 'alignItemsCenter' }}
                    flexWrap={{ default: 'wrap' }}
                    spaceItems={{ default: 'spaceItemsMd' }}
                    style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}
                  >
                    <FlexItem>
                      <Title headingLevel="h2" size="xl">
                        {strings.trackPage.questionsHeading} ({filteredProdQuestions.length})
                      </Title>
                    </FlexItem>
                    {questions.length > 6 && (
                      <FlexItem style={{ width: '320px', maxWidth: '100%' }}>
                        <SearchInput
                          aria-label={strings.trackPage.filterQuestionsPlaceholder}
                          placeholder={strings.trackPage.filterQuestionsPlaceholder}
                          value={prodQFilter}
                          onChange={(_e, v) => setProdQFilter(v)}
                          onClear={() => setProdQFilter('')}
                        />
                      </FlexItem>
                    )}
                  </Flex>
                  {filteredProdQuestions.length === 0 ? (
                    <Alert component="div" isInline variant="info" title={strings.common.noItems} />
                  ) : (
                    <Accordion asDefinitionList={false} isBordered displaySize="lg">
                      {filteredProdQuestions.map((q) => {
                        const isOpen = expandedQ === q.id;
                        return (
                          <AccordionItem key={q.id} isExpanded={isOpen}>
                            <AccordionToggle
                              id={`prod-q-${q.id.replace(/[^a-z0-9-]/gi, '-')}`}
                              onClick={() => setExpandedQ(isOpen ? '' : q.id)}
                            >
                              <span className="spk-toggle-stack">
                                <span className="spk-toggle-stack">
                                  <strong>{q.text}</strong>
                                </span>
                                <span className="spk-meta-line" style={{ marginTop: '2px', fontWeight: 'normal' }}>
                                  <span>{q.track_name}</span>
                                </span>
                              </span>
                            </AccordionToggle>
                            <AccordionContent>
                              {isOpen && (
                                <Stack hasGutter>
                                  {q.why_they_ask && (
                                    <StackItem>
                                      <div className="spk-why-box">
                                        <div className="spk-step-label">{strings.trackPage.qaPainLabel}</div>
                                        <p className="spk-prose" style={{ margin: 0 }}>
                                          {q.why_they_ask}
                                        </p>
                                      </div>
                                    </StackItem>
                                  )}
                                  {q.say_it_like_this && (
                                    <StackItem>
                                      <div className="spk-callout spk-prose">
                                        <strong>{strings.trackPage.sayItLikeThis}:</strong> {q.say_it_like_this}
                                      </div>
                                    </StackItem>
                                  )}
                                  {q.product_features && q.product_features.length > 0 && (
                                    <StackItem>
                                      <div className="spk-tier-block">
                                        <div className="spk-tier-heading">
                                          <span>
                                            {strings.trackPage.customerStack.productSpecificHeading}: {prod.name}
                                          </span>
                                        </div>
                                        <ul className="spk-feature-list">
                                          {q.product_features.map((pf) => (
                                            <li key={pf.id}>
                                              <strong>{pf.name}</strong>
                                              {pf.since && (
                                                <span style={{ color: 'var(--pf-t--global--text--color--subtle)', marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                                  (Since {formatVersionLabel(pf.since)})
                                                </span>
                                              )}
                                              <strong>:</strong> {pf.summary}{' '}
                                              {pf.maturity && pf.maturity !== 'ga' && (
                                                <>
                                                  <MaturityLabel maturityKey={pf.maturity} support={pf.support} />{' '}
                                                </>
                                              )}
                                              <a href={pf.docs_url} target="_blank" rel="noopener noreferrer" aria-label={pf.name}>
                                                <ExternalLinkAltIcon />
                                              </a>
                                              {pf.support && (
                                                <div
                                                  style={{
                                                    marginTop: '3px',
                                                    fontSize: 'var(--pf-t--global--font--size--sm)',
                                                    color: 'var(--pf-t--global--text--color--subtle)',
                                                  }}
                                                >
                                                  <strong>Verified scope &amp; limits:</strong> {pf.support}
                                                </div>
                                              )}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    </StackItem>
                                  )}
                                  {q.companion_products && q.companion_products.length > 0 && (
                                    <StackItem>
                                      <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                        <strong>{strings.trackPage.customerStack.oftenPairedWith}:</strong>{' '}
                                        {q.companion_products.map((cp, idx) => (
                                          <span key={cp.id}>
                                            {idx > 0 ? ' · ' : ''}
                                            <Link to={buildHref(`/product/${cp.id}`)}>
                                              {cp.name}
                                            </Link>
                                          </span>
                                        ))}
                                      </div>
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
                  <OptionalBlocks node={prod as unknown as Record<string, unknown>} headingLevel="h2" />
                </StackItem>
              </Stack>
            )}
          </div>

          {includedOps.length > 0 && (
            <div id="prod-tab-2" role="tabpanel" hidden={effectiveTab !== 2}>
              {effectiveTab === 2 && (
                <Gallery hasGutter minWidths={{ default: '100%', sm: '300px' }}>
                  {includedOps.map((op) => (
                    <GalleryItem key={op.id}>
                      <Card isCompact isFullHeight>
                        <CardTitle>
                          <Link to={buildHref(`/product/${op.id}`)}>{op.name}</Link>
                          {shouldShowShort(op.name, op.short) && (
                            <span style={{ marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)', fontWeight: 'normal', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              ({op.short})
                            </span>
                          )}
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
                              {formatVersionLabel(rel.version)} · {strings.portfolioPage.releaseStatus[rel.status]}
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
                          {strings.portfolioPage.officialReleaseNotes} ({formatVersionLabel(activeRelease.version)}) <ExternalLinkAltIcon />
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
                      <Alert component="div" isInline variant="warning" title={strings.portfolioPage.deprecationsHeading}>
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const stageLabels = new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label]));
  const usingCaps = prod.capabilities.filter((c) => c.features.includes(feat.id));

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath={`/product/${prod.id}`} parentLabel={prod.name} currentLabel={feat.name} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {feat.name}
              </Title>
              <div className="spk-meta-line" style={{ marginTop: '4px' }}>
                <MaturityLabel maturityKey={feat.maturity} support={feat.support} />
                {feat.since && <span className="spk-meta-dot">Since {formatVersionLabel(feat.since)}</span>}
                {feat.stages.length > 0 && (
                  <span className="spk-meta-dot">
                    {feat.stages.map((s) => stageLabels.get(s) ?? s).join(', ')}
                  </span>
                )}
              </div>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Card>
                <CardBody>
                  <div className="spk-prose">
                    <MarkdownText text={feat.summary} />
                  </div>
                  {feat.support && (
                    <div className="spk-callout spk-prose" style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                      <strong>Verified scope &amp; limits:</strong> {feat.support}
                    </div>
                  )}
                  <Content style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
                    <p>
                      <a href={feat.docs_url} target="_blank" rel="noopener noreferrer">
                        {strings.search.officialDocs} <ExternalLinkAltIcon />
                      </a>
                    </p>
                  </Content>
                  <NodeMetaBar
                    file={feat.file}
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
          <OptionalBlocks node={feat as unknown as Record<string, unknown>} headingLevel="h2" />
        </StackItem>
        </Stack>
      </div>
    </PageSection>
    </>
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/tracks" parentLabel={strings.nav.tracks} currentLabel={demo.title} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {demo.title}
              </Title>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <DemoViewer demo={demo} defaultRehearse showFullScreenLink={false} hideTitle />
            </StackItem>
            <StackItem>
              <OptionalBlocks node={demo as unknown as Record<string, unknown>} headingLevel="h2" />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function GlossaryPage() {
  const { term: activeTermId } = useParams();
  const { glossary, buildHref } = useApp();
  const [termFilter, setTermFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const termNameMap = useMemo(
    () => new Map((glossary?.terms ?? []).map((t) => [t.id, t.term])),
    [glossary],
  );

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
                <Alert component="div" isInline variant="info" title={strings.glossaryPage.noMatches} />
              </StackItem>
            ) : (
              <StackItem>
                <Card>
                  <CardBody>
                    <div className="spk-flat-list">
                      {filteredTerms.map((t) => (
                        <div
                          key={t.id}
                          id={`glossary-${t.id}`}
                          className="spk-flat-item"
                          style={
                            activeTermId === t.id
                              ? {
                                  backgroundColor: 'var(--pf-t--global--background--color--secondary--default)',
                                  padding: 'var(--pf-t--global--spacer--md)',
                                  borderRadius: 'var(--pf-t--global--border--radius--small)',
                                }
                              : undefined
                          }
                        >
                          <div className="spk-meta-line" style={{ marginBottom: '4px' }}>
                            <Link to={buildHref(`/glossary/${t.id}`)} style={{ fontSize: 'var(--pf-t--global--font--size--md)', color: 'inherit' }}>
                              <strong>{t.term}</strong>
                            </Link>
                            {t.category && (
                              <span className="spk-meta-dot">{strings.glossaryPage.categories[t.category]}</span>
                            )}
                            {t.aliases && t.aliases.length > 0 && (
                              <span className="spk-meta-dot">
                                {strings.glossaryPage.aliases}: {t.aliases.join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="spk-prose">
                            <MarkdownText text={t.definition} highlightGlossary={false} />
                          </div>
                          {t.analogy && (
                            <p className="spk-prose" style={{ marginTop: '6px', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              <strong>{strings.practice.analogyLabel}:</strong> {t.analogy}
                            </p>
                          )}
                          {t.see_also && t.see_also.length > 0 && (
                            <p style={{ marginTop: '6px', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                              <strong>{strings.glossaryPage.seeAlso}:</strong>{' '}
                              {t.see_also.map((sid, idx) => (
                                <span key={sid}>
                                  {idx > 0 ? ' · ' : ''}
                                  <Link to={buildHref(`/glossary/${sid}`)}>{termNameMap.get(sid) ?? sid}</Link>
                                </span>
                              ))}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardBody>
                </Card>
              </StackItem>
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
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
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/contribute" parentLabel={strings.nav.contribute} currentLabel={strings.resourcesPage.heading} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.resourcesPage.heading}
              </Title>
            </StackItem>
          </Stack>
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
                      <span className="spk-toggle-stack">
                        {strings.resourcesPage.readThisIf}: {r.read_this_if}
                      </span>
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
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            {page === 'journey' && (
              <StackItem>
                <BackNavBar parentPath="/contribute" parentLabel={strings.nav.contribute} currentLabel={doc.title} />
              </StackItem>
            )}
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {doc.title}
              </Title>
            </StackItem>
          </Stack>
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
              <MarkdownText text={doc.markdown} highlightGlossary={false} demoteHeadings />
            </CardBody>
          </Card>
        </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
