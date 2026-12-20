import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  ExpandableSection,
  List,
  ListItem,
  PageSection,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { CveCard } from '../components/CveCard';
import { DemoViewer } from '../components/DemoViewer';
import { MarkdownText } from '../components/MarkdownText';
import { AggregateMaturityLabels, summarizeFeaturesNonGa } from '../components/MaturityLabel';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { ProductBreakdown, type ModularFeature } from '../components/ProductBreakdown';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadCvePage, loadNewsPage, loadTopicPage } from '../lib/data';
import {
  computeExcludedProductSet,
  isCapabilityAllowedForStack,
  isDemoAllowedForStack,
  isResourceAllowedForStack,
  resolveAudienceBlocks,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltCvePage, BuiltNewsPage, BuiltTopicPage } from '../types/generated';

export function NewsPage() {
  const { id = '' } = useParams();
  const { catalog, portfolio, filters, buildHref } = useApp();
  const [news, setNews] = useState<BuiltNewsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setShowControls(false);
    loadNewsPage(id)
      .then((d) => {
        if (active) {
          setNews(d);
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

  const audienceMap = useMemo(
    () => new Map((catalog?.audiences ?? []).map((a) => [a.id, a])),
    [catalog],
  );
  const topicMap = useMemo(
    () => new Map((catalog?.topics ?? []).map((t) => [t.id, t.name])),
    [catalog],
  );

  if (loading || (!error && news?.id !== id)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !news) {
    return <PageErrorState message={error} />;
  }

  const hasExecOrManager = filters.audiences.some((a) => {
    const g = audienceMap.get(a)?.group;
    return g === 'executive' || g === 'manager';
  });

  // Collect all unique modular features linked to this news briefing (both capabilities & questions)
  const newsFeatureMap = new Map<string, ModularFeature>();
  for (const f of news.features ?? []) {
    if (f && typeof f === 'object' && f.id && f.product && !newsFeatureMap.has(f.id)) {
      newsFeatureMap.set(f.id, f as ModularFeature);
    }
  }
  for (const q of news.questions) {
    for (const f of q.features ?? []) {
      if (f && typeof f === 'object' && f.id && f.product && !newsFeatureMap.has(f.id)) {
        newsFeatureMap.set(f.id, f as ModularFeature);
      }
    }
  }
  const newsFeatures = [...newsFeatureMap.values()];

  const newsProductsMap = new Map<string, StackProductMeta>();
  for (const p of portfolio?.products ?? []) {
    newsProductsMap.set(p.id, {
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier ?? 'add-on-product',
      docs: p.docs,
    });
  }
  for (const f of newsFeatures) {
    if (!newsProductsMap.has(f.product)) {
      newsProductsMap.set(f.product, {
        id: f.product,
        short: f.product_short,
        name: f.product_name,
        tier: f.product_tier ?? 'add-on-product',
      });
    }
  }
  const newsStackProducts = [...newsProductsMap.values()];
  const excludedProducts = computeExcludedProductSet(
    newsStackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const capProductsMap = new Map<string, string[]>();
  const addCapProds = (capId: string, prods: string[]) => {
    const existing = new Set(capProductsMap.get(capId) ?? []);
    for (const p of prods) existing.add(p);
    capProductsMap.set(capId, [...existing]);
  };
  for (const [cid, prods] of Object.entries(news.capability_products ?? {})) {
    addCapProds(cid, prods);
  }
  for (const c of news.capabilities) {
    addCapProds(
      c.id,
      (c.features ?? []).map((fid) => String(fid).split('/')[0]).filter(Boolean),
    );
  }
  for (const q of news.questions) {
    for (const cd of q.capability_details ?? []) {
      addCapProds(
        cd.id,
        (cd.features ?? []).map((fid) => String(fid).split('/')[0]).filter(Boolean),
      );
    }
  }
  const isCapAllowed = (capId: string) =>
    isCapabilityAllowedForStack(capId, capProductsMap, excludedProducts);
  const visibleNewsQuestions = news.questions.filter(
    (q) => (q.features ?? []).length === 0 || (q.features ?? []).some((f) => !excludedProducts.has(f.product)),
  );
  const visibleNewsCapabilities = news.capabilities.filter((c) => isCapAllowed(c.id));
  const visibleNewsDemos = news.demos.filter((d) =>
    isDemoAllowedForStack(d, capProductsMap, excludedProducts, newsStackProducts),
  );

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/news" parentLabel={strings.today.allNewsHeading} currentLabel={news.title} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {news.title}
              </Title>
              <div className="spk-meta-line" style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                <span>{news.date}</span>
                <span className="spk-meta-dot">{strings.enums.heat[news.heat]}</span>
                {news.topics?.map((t) => (
                  <span key={t} className="spk-meta-dot">
                    <Link to={buildHref(`/topic/${t}`)}>{topicMap.get(t) ?? t}</Link>
                  </span>
                ))}
              </div>
              <NodeMetaBar
                key={news.file}
                file={news.file}
                status={news.status}
                reviewed={news.reviewed}
                stale={news.stale}
              />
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
              <Stack hasGutter>
                <StackItem>
                  <div className="spk-step-label">1 · {strings.today.whatHappened}</div>
                  <div className="spk-prose">
                    <MarkdownText text={news.what_happened} />
                  </div>
                </StackItem>
                <StackItem>
                  <div className="spk-why-box">
                    <div className="spk-step-label">2 · {strings.today.whyCustomersCare}</div>
                    <div className="spk-prose">
                      <MarkdownText text={news.why_customers_care} />
                    </div>
                  </div>
                </StackItem>
                <StackItem>
                  <div className="spk-callout spk-prose">
                    <div className="spk-step-label">3 · {strings.today.howToRespond}</div>
                    <MarkdownText text={news.talk_track_30s} highlightGlossary={false} />
                  </div>
                </StackItem>
              </Stack>
            </CardBody>
          </Card>
        </StackItem>

        {news.audiences && Object.keys(news.audiences).length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.prepSheet.audienceFramingHeading}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {Object.entries(news.audiences).map(([audId, text]) => (
                    <div key={audId} className="spk-flat-item spk-prose">
                      <div>
                        <strong>{audienceMap.get(audId)?.name ?? audId}</strong>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <MarkdownText text={text} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <Card isCompact>
            <CardTitle>{strings.today.theyWillAsk}</CardTitle>
            <CardBody>
              <List isPlain>
                {news.they_will_ask.map((q, i) => (
                  <ListItem key={i} style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                    {typeof q === 'string' ? (
                      <span>{q}</span>
                    ) : (
                      <span className="spk-toggle-stack spk-prose">
                        <span className="spk-toggle-stack">
                          <strong>{q.ask}</strong>
                        </span>
                        <span className="spk-toggle-stack" style={{ color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                          {q.answer}
                        </span>
                      </span>
                    )}
                  </ListItem>
                ))}
              </List>
            </CardBody>
          </Card>
        </StackItem>

        {news.cve_cards.length > 0 && (
          <StackItem>
            <Stack hasGutter>
              {news.cve_cards.map((cve) => (
                <StackItem key={cve.id}>
                  <CveCard cve={cve} headingLevel="h2" />
                </StackItem>
              ))}
            </Stack>
          </StackItem>
        )}

        {visibleNewsQuestions.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.trackPage.questionsHeading}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {visibleNewsQuestions.map((q) => {
                    const blocks = resolveAudienceBlocks(q, filters.audiences, audienceMap, isCapAllowed);
                    return (
                      <div key={q.id} className="spk-flat-item spk-prose">
                        <div>
                          <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>
                            <strong>{q.text}</strong>
                          </Link>
                        </div>
                        <div style={{ marginTop: '4px' }}>
                          {blocks.length > 0 ? (
                            blocks.map((b) => {
                              const mdText = b.overrideText ?? b.defaultAnswer;
                              return (
                                <div key={b.audience.id}>
                                  <strong>{b.audience.name}:</strong>{' '}
                                  {mdText ? (
                                    <MarkdownText text={mdText} />
                                  ) : (
                                    b.outcomes?.map((o) => o.risk).join(' ')
                                  )}
                                </div>
                              );
                            })
                          ) : (
                            <MarkdownText text={q.answer} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {visibleNewsCapabilities.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.search.groups.capabilities}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {visibleNewsCapabilities.map((cap) => (
                    <div key={cap.id} className="spk-flat-item spk-prose">
                      <div>
                        <Link to={buildHref(`/capability/${cap.id}`)}>
                          <strong>{cap.name}</strong>
                        </Link>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <MarkdownText text={cap.concept} />
                      </div>
                      {hasExecOrManager && cap.outcomes && (
                        <DescriptionList isCompact orientation={{ md: 'horizontal' }} style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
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
                      )}
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {newsFeatures.length > 0 && (
          <StackItem>
            <Card>
              <CardBody>
                <ProductBreakdown features={newsFeatures} excludedProducts={excludedProducts} headingLevel="h2" />
              </CardBody>
            </Card>
          </StackItem>
        )}

        {visibleNewsDemos.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.search.groups.demos}
            </Title>
            {visibleNewsDemos.map((d) => (
              <DemoViewer key={d.id} demo={d} />
            ))}
          </StackItem>
        )}

        {news.controls.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardBody>
                <ExpandableSection
                  toggleText={`${strings.trackPage.complianceToggle} (${news.controls.length})`}
                  isExpanded={showControls}
                  onToggle={(_e, exp) => setShowControls(exp)}
                >
                  <div style={{ marginTop: 'var(--pf-t--global--spacer--sm)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                    {news.controls.map((c, idx) => (
                      <span key={c.id}>
                        {idx > 0 ? ' · ' : ''}
                        <Link to={buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`)}>
                          {c.framework_name} {c.key}
                        </Link>
                      </span>
                    ))}
                  </div>
                </ExpandableSection>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <Title headingLevel="h2" size="md">
            {strings.demo.sources}
          </Title>
          <List>
            {news.sources.map((s) => (
              <ListItem key={s}>
                <a className="spk-break-url" href={s} target="_blank" rel="noopener noreferrer">
                  {s} <ExternalLinkAltIcon />
                </a>
              </ListItem>
            ))}
          </List>
        </StackItem>

        <StackItem>
          <OptionalBlocks node={news as unknown as Record<string, unknown>} />
        </StackItem>
      </Stack>
        </div>
      </PageSection>
    </>
  );
}

export function CvePage() {
  const { cveId = '' } = useParams();
  const { buildHref } = useApp();
  const [cve, setCve] = useState<BuiltCvePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadCvePage(cveId)
      .then((d) => {
        if (active) {
          setCve(d);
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
  }, [cveId]);

  if (loading || (!error && cve?.id !== cveId)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !cve) {
    return <PageErrorState message={error} />;
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/" parentLabel={strings.nav.today} currentLabel={cve.id} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {cve.id}
                {cve.name ? ` — ${cve.name}` : ''}
              </Title>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
        <StackItem>
          <Alert component="div" isInline isPlain variant="info" title={strings.today.areWeAffectedScopeTitle}>
            {strings.today.areWeAffectedScopeBody}{' '}
            <a
              href={strings.today.areWeAffectedCveDbUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {strings.today.areWeAffectedCveDbLink} <ExternalLinkAltIcon />
            </a>
            .
          </Alert>
        </StackItem>
        <StackItem>
          <CveCard key={cve.id} cve={cve} showMeta headingLevel="h2" />
        </StackItem>
        {cve.news.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.today.pulseHeading}</CardTitle>
              <CardBody>
                <List>
                  {cve.news.map((n) => (
                    <ListItem key={n.id}>
                      <Link to={buildHref(`/news/${n.id}`)}>{n.title}</Link> ({n.date})
                    </ListItem>
                  ))}
                </List>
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

export function TopicPage() {
  const { id = '' } = useParams();
  const { portfolio, filters, buildHref } = useApp();
  const [topic, setTopic] = useState<BuiltTopicPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadTopicPage(id)
      .then((d) => {
        if (active) {
          setTopic(d);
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

  if (loading || (!error && topic?.id !== id)) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !topic) {
    return <PageErrorState message={error} />;
  }

  const topicStackProducts: StackProductMeta[] = (portfolio?.products ?? []).map((p) => ({
    id: p.id,
    short: p.short,
    name: p.name,
    tier: p.tier ?? 'add-on-product',
    docs: p.docs,
  }));
  const topicExcludedProducts = computeExcludedProductSet(
    topicStackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const topicCapProductsMap = new Map<string, string[]>();
  for (const c of topic.capabilities) {
    const prods = [...new Set((c.features ?? []).map((fid) => String(fid).split('/')[0]).filter(Boolean))];
    topicCapProductsMap.set(c.id, prods);
  }
  const visibleTopicQuestions = topic.questions.filter(
    (q) => !q.products || q.products.length === 0 || q.products.some((pid) => !topicExcludedProducts.has(pid)),
  );
  const visibleTopicCapabilities = topic.capabilities.filter((c) =>
    isCapabilityAllowedForStack(c.id, topicCapProductsMap, topicExcludedProducts),
  );
  const visibleTopicResources = topic.resources.filter((r) =>
    isResourceAllowedForStack(
      r,
      topicExcludedProducts,
      topicStackProducts,
      filters.stackMode,
      filters.excludedProducts,
    ),
  );

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/" parentLabel={strings.nav.today} currentLabel={topic.name} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {topic.name}
              </Title>
              <MarkdownText text={topic.summary} />
              <NodeMetaBar
                key={topic.file}
                file={topic.file}
                status={topic.status}
                reviewed={topic.reviewed}
                stale={topic.stale}
              />
            </StackItem>
          </Stack>
        </div>
      </PageSection>
      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>

        {visibleTopicQuestions.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.trackPage.questionsHeading}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {visibleTopicQuestions.map((q) => (
                    <div key={q.id} className="spk-flat-item spk-prose">
                      <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>
                        <strong>{q.text}</strong>
                      </Link>
                      <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                        <MarkdownText text={q.answer} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {visibleTopicCapabilities.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.search.groups.capabilities}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {visibleTopicCapabilities.map((c) => (
                    <div key={c.id} className="spk-flat-item spk-prose">
                      <Link to={buildHref(`/capability/${c.id}`)}>
                        <strong>{c.name}</strong>
                      </Link>
                      <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                        <MarkdownText text={c.concept} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {topic.news.length > 0 && (
          <StackItem>
            <Card>
              <CardTitle>{strings.today.pulseHeading}</CardTitle>
              <CardBody>
                <div className="spk-flat-list">
                  {topic.news.map((n) => {
                    const visibleNewsNotes = n.features
                      ? summarizeFeaturesNonGa(n.features.filter((f) => !topicExcludedProducts.has(f.product)))
                      : n.non_ga_notes;
                    return (
                      <div key={n.id} className="spk-flat-item spk-prose">
                        <Link to={buildHref(`/news/${n.id}`)}>
                          <strong>{n.title}</strong>
                        </Link>{' '}
                        <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                          · {n.date}
                        </span>
                        <AggregateMaturityLabels notes={visibleNewsNotes} inlineMargin="6px" />
                        <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                          <MarkdownText text={n.talk_track_30s} highlightGlossary={false} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          </StackItem>
        )}

        {visibleTopicResources.length > 0 && (
          <StackItem>
            <Card isCompact>
              <CardTitle>{strings.trackPage.readMore}</CardTitle>
              <CardBody>
                <List isPlain>
                  {visibleTopicResources.map((r) => (
                    <ListItem key={r.id} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        <strong>{r.title}</strong> <ExternalLinkAltIcon />
                      </a>{' '}
                      — {r.read_this_if}
                    </ListItem>
                  ))}
                </List>
              </CardBody>
            </Card>
          </StackItem>
        )}

        <StackItem>
          <OptionalBlocks node={topic as unknown as Record<string, unknown>} headingLevel="h2" />
        </StackItem>
      </Stack>
        </div>
      </PageSection>
    </>
  );
}
