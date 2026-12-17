import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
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
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { BackNavBar } from '../components/BackNavBar';
import { CveCard } from '../components/CveCard';
import { DemoViewer } from '../components/DemoViewer';
import { MarkdownText } from '../components/MarkdownText';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { ProductBreakdown, type ModularFeature } from '../components/ProductBreakdown';
import { useApp } from '../lib/context';
import { loadCvePage, loadNewsPage, loadTopicPage } from '../lib/data';
import { resolveAudienceBlocks } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltCvePage, BuiltNewsPage, BuiltTopicPage } from '../types/generated';

export function NewsPage() {
  const { id = '' } = useParams();
  const { catalog, filters, buildHref } = useApp();
  const navigate = useNavigate();
  const [news, setNews] = useState<BuiltNewsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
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

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !news) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const hasExecOrManager = filters.audiences.some((a) => {
    const g = audienceMap.get(a)?.group;
    return g === 'executive' || g === 'manager';
  });

  // Collect all unique modular features linked to this news briefing for actionable per-product cards
  const newsFeatureMap = new Map<string, ModularFeature>();
  for (const q of news.questions) {
    for (const f of q.features ?? []) {
      if (f && typeof f === 'object' && f.id && f.product && !newsFeatureMap.has(f.id)) {
        newsFeatureMap.set(f.id, f as ModularFeature);
      }
    }
  }
  const newsFeatures = [...newsFeatureMap.values()];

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
              <LabelGroup>
                <Label color={news.heat === 'high' ? 'red' : news.heat === 'medium' ? 'orange' : 'grey'}>
                  {strings.enums.heat[news.heat]}
                </Label>
                <Label variant="outline">{news.date}</Label>
                {news.topics?.map((t) => (
                  <Label key={t} color="blue" onClick={() => navigate(buildHref(`/topic/${t}`))}>
                    {t}
                  </Label>
                ))}
              </LabelGroup>
              <NodeMetaBar
                file={news.file}
                owner={news.owner}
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
            <CardTitle>{strings.today.whatHappened}</CardTitle>
            <CardBody>
              <MarkdownText text={news.what_happened} />
              <MarkdownText text={news.why_customers_care} />
            <div className="spk-callout">
              <strong>{strings.today.sayPrefix}</strong>{' '}
              <MarkdownText text={news.talk_track_30s} highlightGlossary={false} />
            </div>
            </CardBody>
          </Card>
        </StackItem>

        {news.audiences && Object.keys(news.audiences).length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.prepSheet.audienceFramingHeading}
            </Title>
            <Stack hasGutter>
              {Object.entries(news.audiences).map(([audId, text]) => (
                <StackItem key={audId}>
                  <Card isCompact>
                    <CardTitle>{audienceMap.get(audId)?.name ?? audId}</CardTitle>
                    <CardBody>
                      <MarkdownText text={text} />
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
            </Stack>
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
                      <div>
                        <div>
                          <strong>{q.ask}</strong>
                        </div>
                        <div style={{ color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                          {q.answer}
                        </div>
                      </div>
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
                  <CveCard cve={cve} />
                </StackItem>
              ))}
            </Stack>
          </StackItem>
        )}

        {news.questions.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.trackPage.questionsHeading}
            </Title>
            <Stack hasGutter>
              {news.questions.map((q) => {
                const blocks = resolveAudienceBlocks(q, filters.audiences, audienceMap);
                return (
                  <StackItem key={q.id}>
                    <Card isCompact>
                      <CardTitle>
                        <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>{q.text}</Link>
                      </CardTitle>
                      <CardBody>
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
                      </CardBody>
                    </Card>
                  </StackItem>
                );
              })}
            </Stack>
          </StackItem>
        )}

        {newsFeatures.length > 0 && (
          <StackItem>
            <Card>
              <CardBody>
                <ProductBreakdown features={newsFeatures} />
              </CardBody>
            </Card>
          </StackItem>
        )}

        {news.capabilities.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.search.groups.capabilities}
            </Title>
            <Stack hasGutter>
              {news.capabilities.map((cap) => (
                <StackItem key={cap.id}>
                  <Card isCompact>
                    <CardTitle>
                      <Link to={buildHref(`/capability/${cap.id}`)}>{cap.name}</Link>
                    </CardTitle>
                    <CardBody>
                      <MarkdownText text={cap.concept} />
                      {hasExecOrManager && cap.outcomes && (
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
                      )}
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
            </Stack>
          </StackItem>
        )}

        {news.demos.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.search.groups.demos}
            </Title>
            {news.demos.map((d) => (
              <DemoViewer key={d.id} demo={d} />
            ))}
          </StackItem>
        )}

        {news.controls.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.trackPage.tabs.frameworks}
            </Title>
            <LabelGroup>
              {news.controls.map((c) => (
                <Label
                  key={c.id}
                  variant="outline"
                  onClick={() => navigate(buildHref(`/control/${c.framework}/${encodeURIComponent(c.key)}`))}
                >
                  {c.framework_name} {c.key}
                </Label>
              ))}
            </LabelGroup>
          </StackItem>
        )}

        <StackItem>
          <Title headingLevel="h2" size="md">
            {strings.demo.sources}
          </Title>
          <List>
            {news.sources.map((s) => (
              <ListItem key={s}>
                <a href={s} target="_blank" rel="noopener noreferrer">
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

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !cve) {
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
          <Alert isInline isPlain variant="info" title={strings.today.areWeAffectedScopeTitle}>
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
          <CveCard cve={cve} showMeta />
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
  const { buildHref } = useApp();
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

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !topic) {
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
                file={topic.file}
                owner={topic.owner}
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

        {topic.questions.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.trackPage.questionsHeading}
            </Title>
            <List>
              {topic.questions.map((q) => (
                <ListItem key={q.id}>
                  <Link to={buildHref(`/track/${q.track}`, { q: q.slug })}>
                    <strong>{q.text}</strong>
                  </Link>
                  <MarkdownText text={q.answer} />
                </ListItem>
              ))}
            </List>
          </StackItem>
        )}

        {topic.capabilities.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.search.groups.capabilities}
            </Title>
            <List>
              {topic.capabilities.map((c) => (
                <ListItem key={c.id}>
                  <Link to={buildHref(`/capability/${c.id}`)}>
                    <strong>{c.name}</strong>
                  </Link>
                  <MarkdownText text={c.concept} />
                </ListItem>
              ))}
            </List>
          </StackItem>
        )}

        {topic.news.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.today.pulseHeading}
            </Title>
            <List>
              {topic.news.map((n) => (
                <ListItem key={n.id}>
                  <Link to={buildHref(`/news/${n.id}`)}>
                    <strong>{n.title}</strong>
                  </Link>{' '}
                  ({n.date})
                  <MarkdownText text={n.talk_track_30s} highlightGlossary={false} />
                </ListItem>
              ))}
            </List>
          </StackItem>
        )}

        {topic.resources.length > 0 && (
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.trackPage.readMore}
            </Title>
            <List>
              {topic.resources.map((r) => (
                <ListItem key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.title}
                  </a>{' '}
                  — {r.read_this_if}
                </ListItem>
              ))}
            </List>
          </StackItem>
        )}

        <StackItem>
          <OptionalBlocks node={topic as unknown as Record<string, unknown>} />
        </StackItem>
      </Stack>
        </div>
      </PageSection>
    </>
  );
}
