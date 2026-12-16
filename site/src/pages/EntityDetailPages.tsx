import {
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
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { DemoViewer } from '../components/DemoViewer';
import { FeaturesTable } from '../components/FeaturesTable';
import { MarkdownText } from '../components/MarkdownText';
import { MaturityLabel } from '../components/MaturityLabel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { SolutionLayersCard } from '../components/SolutionLayersCard';
import { useApp } from '../lib/context';
import {
  buildSuggestIssueUrl,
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
                {cap.hub_details.map((h) => (
                  <div key={h.id}>
                    <strong>{h.name}</strong> ({strings.enums.coverage[h.coverage]}):{' '}
                    <LabelGroup>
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
                ))}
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
                      <a href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.title}
                      </a>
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

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const { buildHref } = useApp();
  const [prod, setProd] = useState<BuiltProductPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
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
  }, [id]);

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

  return (
    <PageSection className="spk-page-canvas">
      <div className="spk-container">
        <Stack hasGutter>
          <StackItem>
            <Card>
              <CardBody>
                <Title headingLevel="h1" size="2xl">
                  {prod.name} ({prod.short})
                </Title>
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
                  owner={prod.owner}
                  status={prod.status}
                  reviewed={prod.reviewed}
                  stale={prod.stale}
                />
              </CardBody>
            </Card>
          </StackItem>

        <StackItem>
          <FeaturesTable features={prod.features} />
        </StackItem>

        {prod.capabilities.length > 0 && (
          <StackItem>
            <Card isCompact>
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
          </StackItem>
        )}

        <StackItem>
          <OptionalBlocks node={prod as unknown as Record<string, unknown>} />
        </StackItem>
        </Stack>
      </div>
    </PageSection>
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

  if (!glossary) return null;

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Title headingLevel="h1" size="2xl">
            {strings.glossaryPage.heading}
          </Title>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {glossary.terms.map((t) => (
          <StackItem key={t.id}>
            <Card isCompact isSelected={activeTermId === t.id}>
              <CardTitle>
                <Link to={buildHref(`/glossary/${t.id}`)}>{t.term}</Link>
              </CardTitle>
              <CardBody>
                <MarkdownText text={t.definition} highlightGlossary={false} />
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
        ))}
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
  const { meta, buildHref } = useApp();
  const [doc, setDoc] = useState<BuiltMarkdownPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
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

  const suggestQ = buildSuggestIssueUrl(meta, 'add-question.yml');
  const suggestN = buildSuggestIssueUrl(meta, 'suggest-news.yml');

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
              {suggestQ && (
                <FlexItem>
                  <Button variant="primary" component="a" href={suggestQ} target="_blank" rel="noopener noreferrer">
                    {strings.contributePage.suggestQuestion}
                  </Button>
                </FlexItem>
              )}
              {suggestN && (
                <FlexItem>
                  <Button variant="secondary" component="a" href={suggestN} target="_blank" rel="noopener noreferrer">
                    {strings.contributePage.suggestNews}
                  </Button>
                </FlexItem>
              )}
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
              <FlexItem>
                <Button variant="link" component="a" href="./offline/security-kit-offline.zip">
                  {strings.contributePage.offlineZipLink}
                </Button>
              </FlexItem>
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
