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
  Sidebar,
  SidebarContent,
  SidebarPanel,
  Spinner,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CveCard } from '../components/CveCard';
import { MarkdownText } from '../components/MarkdownText';
import { NodeMetaBar } from '../components/NodeMetaBar';
import { useApp } from '../lib/context';
import { loadToday } from '../lib/data';
import { useReadiness } from '../lib/readiness';
import { strings } from '../strings';
import type { BuiltToday } from '../types/generated';

function heatColor(heat: 'high' | 'medium' | 'low'): LabelProps['color'] {
  if (heat === 'high') return 'red';
  if (heat === 'medium') return 'orange';
  return 'grey';
}

function severityColor(sev?: string): LabelProps['color'] {
  if (sev === 'critical') return 'red';
  if (sev === 'important') return 'orange';
  if (sev === 'moderate') return 'yellow';
  return 'grey';
}

function parseCveOrder(id: string): [number, number] {
  const m = /^CVE-(\d{4})-(\d+)$/i.exec(id);
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

function compareCveNewestFirst(a: { id: string }, b: { id: string }): number {
  const [ya, na] = parseCveOrder(a.id);
  const [yb, nb] = parseCveOrder(b.id);
  if (yb !== ya) return yb - ya;
  if (nb !== na) return nb - na;
  return b.id.localeCompare(a.id);
}

export function TodayPage() {
  const { catalog, filters, buildHref } = useApp();
  const { learnedTracks, masteredCards } = useReadiness();
  const navigate = useNavigate();
  const [today, setToday] = useState<BuiltToday | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedNews, setExpandedNews] = useState<string>('');
  const [expandedCve, setExpandedCve] = useState<string>('');
  const [newsFilter, setNewsFilter] = useState<string>('');
  const [heatFilter, setHeatFilter] = useState<string>('');
  const [productFilter, setProductFilter] = useState<string>('');

  useEffect(() => {
    let active = true;
    loadToday()
      .then((d) => {
        if (active) {
          setToday(d);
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

  const newsProducts = useMemo(() => {
    const map = new Map<string, { id: string; short: string; name: string; tier?: string }>();
    for (const item of today?.items ?? []) {
      for (const p of item.products ?? []) {
        if (!map.has(p.id)) map.set(p.id, p);
      }
    }
    const rank: Record<string, number> = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2 };
    return [...map.values()].sort((a, b) => (rank[a.tier ?? ''] ?? 9) - (rank[b.tier ?? ''] ?? 9) || a.short.localeCompare(b.short));
  }, [today]);

  const filteredNews = useMemo(() => {
    const kw = newsFilter.trim().toLowerCase();
    return (today?.items ?? []).filter((item) => {
      if (heatFilter && item.heat !== heatFilter) return false;
      if (productFilter && !(item.products ?? []).some((p) => p.id === productFilter)) return false;
      if (!kw) return true;
      return (
        item.title.toLowerCase().includes(kw) ||
        item.what_happened.toLowerCase().includes(kw) ||
        item.talk_track_30s.toLowerCase().includes(kw) ||
        (item.cves ?? []).some((c) => c.toLowerCase().includes(kw)) ||
        (item.products ?? []).some((p) => p.short.toLowerCase().includes(kw) || p.name.toLowerCase().includes(kw)) ||
        (item.topics ?? []).some((t) => t.toLowerCase().includes(kw))
      );
    });
  }, [today, newsFilter, heatFilter, productFilter]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }

  if (error || !today || !catalog) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  const topicMap = new Map(catalog.topics.map((t) => [t.id, t.name]));
  const sortedCves = [...today.cves].sort(compareCveNewestFirst);
  const allTopics = [...catalog.topics].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsFlexStart' }} flexWrap={{ default: 'wrap' }}>
                <FlexItem>
                  <Title headingLevel="h1" size="2xl">
                    {strings.today.heading}
                  </Title>
                  <Content>
                    <p>{strings.home.heroSubtitle}</p>
                  </Content>
                </FlexItem>
                <FlexItem>
                  <Label variant="outline">
                    {strings.common.built}: {today.built_date}
                  </Label>
                </FlexItem>
              </Flex>
            </StackItem>

            <StackItem>
              <Gallery hasGutter minWidths={{ default: '280px' }}>
                <GalleryItem>
                  <Card isCompact isFullHeight className="spk-hero-card">
                    <CardTitle>{strings.home.learnCardTitle}</CardTitle>
                    <CardBody>
                      <Content>
                        <p>{strings.home.learnCardBody}</p>
                      </Content>
                      <Label color="blue" isCompact>
                        {learnedTracks.length} / {catalog.tracks.length} {strings.home.tracksReadyProgress}
                      </Label>
                    </CardBody>
                    <CardFooter>
                      <Button variant="primary" component={(props) => <Link {...props} to={buildHref('/tracks')} />}>
                        {strings.home.learnCardCta}
                      </Button>
                    </CardFooter>
                  </Card>
                </GalleryItem>

                <GalleryItem>
                  <Card isCompact isFullHeight className="spk-hero-card">
                    <CardTitle>{strings.home.prepCardTitle}</CardTitle>
                    <CardBody>
                      <Content>
                        <p>{strings.home.prepCardBody}</p>
                      </Content>
                    </CardBody>
                    <CardFooter>
                      <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/prep')} />}>
                        {strings.home.prepCardCta}
                      </Button>
                    </CardFooter>
                  </Card>
                </GalleryItem>

                <GalleryItem>
                  <Card isCompact isFullHeight className="spk-hero-card">
                    <CardTitle>{strings.home.practiceCardTitle}</CardTitle>
                    <CardBody>
                      <Content>
                        <p>{strings.home.practiceCardBody}</p>
                      </Content>
                      {masteredCards.length > 0 && (
                        <Label color="green" isCompact>
                          {masteredCards.length} {strings.home.cardsMasteredProgress}
                        </Label>
                      )}
                    </CardBody>
                    <CardFooter>
                      <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/practice')} />}>
                        {strings.home.practiceCardCta}
                      </Button>
                    </CardFooter>
                  </Card>
                </GalleryItem>
              </Gallery>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Sidebar hasGutter isPanelRight>
            <SidebarContent>
              <Stack hasGutter>
                <StackItem>
                  <Title headingLevel="h2" size="xl">
                    {strings.today.pulseHeading} ({filteredNews.length})
                  </Title>
                </StackItem>

                {today.items.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardBody>
                        <Stack hasGutter>
                          <StackItem>
                            <Flex
                              spaceItems={{ default: 'spaceItemsMd' }}
                              alignItems={{ default: 'alignItemsCenter' }}
                              flexWrap={{ default: 'wrap' }}
                            >
                              <FlexItem style={{ flex: '1 1 260px' }}>
                                <SearchInput
                                  aria-label={strings.today.filterNewsPlaceholder}
                                  placeholder={strings.today.filterNewsPlaceholder}
                                  value={newsFilter}
                                  onChange={(_e, v) => setNewsFilter(v)}
                                  onClear={() => setNewsFilter('')}
                                />
                              </FlexItem>
                              <FlexItem>
                                <LabelGroup numLabels={6}>
                                  {(['', 'high', 'medium'] as const).map((h) => (
                                    <Label
                                      key={h || 'all'}
                                      isCompact
                                      color={heatFilter === h ? (h === 'high' ? 'red' : h === 'medium' ? 'orange' : 'blue') : 'grey'}
                                      onClick={() => setHeatFilter(h)}
                                    >
                                      {h ? strings.enums.heat[h] : strings.common.all}
                                    </Label>
                                  ))}
                                </LabelGroup>
                              </FlexItem>
                            </Flex>
                          </StackItem>
                          {newsProducts.length > 0 && (
                            <StackItem>
                              <LabelGroup numLabels={16}>
                                <Label
                                  isCompact
                                  color={!productFilter ? 'blue' : 'grey'}
                                  onClick={() => setProductFilter('')}
                                >
                                  {strings.today.allProductsFilter}
                                </Label>
                                {newsProducts.map((p) => (
                                  <Label
                                    key={p.id}
                                    isCompact
                                    color={
                                      productFilter === p.id
                                        ? p.tier === 'core-platform'
                                          ? 'blue'
                                          : p.tier === 'included-operator'
                                            ? 'green'
                                            : 'orange'
                                        : 'grey'
                                    }
                                    onClick={() => setProductFilter(productFilter === p.id ? '' : p.id)}
                                  >
                                    {p.short}
                                  </Label>
                                ))}
                              </LabelGroup>
                            </StackItem>
                          )}
                        </Stack>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                {today.items.length === 0 ? (
                  <StackItem>
                    <Alert isInline variant="info" title={strings.today.noCurrentNews} />
                  </StackItem>
                ) : filteredNews.length === 0 ? (
                  <StackItem>
                    <Alert isInline variant="info" title={strings.today.noMatchingNews} />
                  </StackItem>
                ) : (
                  <StackItem>
                    <Accordion asDefinitionList={false} isBordered displaySize="lg">
                      {filteredNews.map((item) => {
                        const isOpen = expandedNews === item.id;
                        const firstAud = filters.audiences.find((a) => item.audiences?.[a]);
                        const talkTrack = firstAud && item.audiences?.[firstAud] ? item.audiences[firstAud] : item.talk_track_30s;
                        const firstTopicId = item.topics?.[0];

                        return (
                          <AccordionItem key={item.id} isExpanded={isOpen}>
                            <AccordionToggle
                              id={`news-toggle-${item.id}`}
                              onClick={() => setExpandedNews(isOpen ? '' : item.id)}
                            >
                              <Stack hasGutter={false}>
                                <StackItem>
                                  <LabelGroup numLabels={10}>
                                    <Label color={heatColor(item.heat)} isCompact>
                                      {strings.enums.heat[item.heat]}
                                    </Label>
                                    {firstTopicId && (
                                      <Label color="blue" isCompact>
                                        {topicMap.get(firstTopicId) ?? firstTopicId}
                                      </Label>
                                    )}
                                    {(item.products ?? []).slice(0, 4).map((p) => (
                                      <Label
                                        key={p.id}
                                        isCompact
                                        variant="outline"
                                        color={p.tier === 'core-platform' ? 'blue' : p.tier === 'included-operator' ? 'green' : 'orange'}
                                      >
                                        {p.short}
                                      </Label>
                                    ))}
                                    {(item.cves ?? []).map((cid) => (
                                      <Label key={cid} color="red" isCompact variant="outline">
                                        {cid}
                                      </Label>
                                    ))}
                                    <Label variant="outline" isCompact>
                                      {item.date}
                                    </Label>
                                  </LabelGroup>
                                </StackItem>
                                <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                                  <strong>{item.title}</strong>
                                </StackItem>
                              </Stack>
                            </AccordionToggle>
                            <AccordionContent id={`news-content-${item.id}`}>
                              {isOpen && (
                                <Stack hasGutter>
                                  <StackItem>
                                    <div className="spk-callout">
                                      <strong>{strings.trackPage.sayItLikeThis}:</strong> {talkTrack}
                                    </div>
                                  </StackItem>
                                  <StackItem>
                                    <MarkdownText text={item.what_happened} />
                                  </StackItem>
                                  <StackItem>
                                    <Title headingLevel="h3" size="md">
                                      {strings.today.theyWillAsk}
                                    </Title>
                                    <List>
                                      {item.they_will_ask.map((q, idx) => (
                                        <ListItem key={idx}>{q}</ListItem>
                                      ))}
                                    </List>
                                  </StackItem>
                                  {item.products && item.products.length > 0 && (
                                    <StackItem>
                                      <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                                        <FlexItem>
                                          <strong>{strings.today.productsInvolved}:</strong>
                                        </FlexItem>
                                        <FlexItem>
                                          <LabelGroup numLabels={12}>
                                            {item.products.map((p) => (
                                              <Label
                                                key={p.id}
                                                isCompact
                                                color={p.tier === 'core-platform' ? 'blue' : p.tier === 'included-operator' ? 'green' : 'orange'}
                                                onClick={() => navigate(buildHref(`/product/${p.id}`))}
                                              >
                                                {p.name} ({p.short})
                                              </Label>
                                            ))}
                                          </LabelGroup>
                                        </FlexItem>
                                      </Flex>
                                    </StackItem>
                                  )}
                                  {((item.tracks && item.tracks.length > 0) || (item.quick_questions && item.quick_questions.length > 0)) && (
                                    <StackItem>
                                      <Title headingLevel="h3" size="md" style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                        {strings.today.relatedTracksAndQa}
                                      </Title>
                                      {item.tracks && item.tracks.length > 0 && (
                                        <div style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                                          <LabelGroup numLabels={8}>
                                            {item.tracks.map((tr) => (
                                              <Label
                                                key={tr.id}
                                                isCompact
                                                color="blue"
                                                onClick={() => navigate(buildHref(`/track/${tr.id}`))}
                                              >
                                                {tr.name} →
                                              </Label>
                                            ))}
                                          </LabelGroup>
                                        </div>
                                      )}
                                      {item.quick_questions && item.quick_questions.length > 0 && (
                                        <List isPlain>
                                          {item.quick_questions.map((qq) => (
                                            <ListItem key={qq.id}>
                                              <Link to={buildHref(`/track/${qq.track}`, { q: qq.slug })}>
                                                {qq.text} →
                                              </Link>
                                            </ListItem>
                                          ))}
                                        </List>
                                      )}
                                    </StackItem>
                                  )}
                                  <StackItem>
                                    <Flex spaceItems={{ default: 'spaceItemsMd' }} flexWrap={{ default: 'wrap' }}>
                                      <FlexItem>
                                        <Button
                                          variant="primary"
                                          component={(props) => <Link {...props} to={buildHref(`/news/${item.id}`)} />}
                                        >
                                          {strings.common.openFullAnswer}
                                        </Button>
                                      </FlexItem>
                                      {item.first_demo && (
                                        <FlexItem>
                                          <Button
                                            variant="secondary"
                                            component={(props) => (
                                              <Link {...props} to={buildHref(`/demo/${item.first_demo!.id}`)} />
                                            )}
                                          >
                                            {strings.common.showIt}
                                            {item.first_demo.minutes !== undefined
                                              ? ` (${item.first_demo.minutes} ${strings.common.minutesShort})`
                                              : ''}
                                          </Button>
                                        </FlexItem>
                                      )}
                                    </Flex>
                                  </StackItem>
                                  <StackItem>
                                    <NodeMetaBar
                                      file={item.file}
                                      status={item.status}
                                      reviewed={item.reviewed}
                                      stale={item.stale}
                                    />
                                  </StackItem>
                                </Stack>
                              )}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  </StackItem>
                )}

                {sortedCves.length > 0 && (
                  <>
                    <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                      <Title headingLevel="h2" size="xl">
                        {strings.today.areWeAffectedHeading} ({sortedCves.length})
                      </Title>
                    </StackItem>
                    <StackItem>
                      <Accordion asDefinitionList={false} isBordered displaySize="lg">
                        {sortedCves.map((cve) => {
                          const isOpen = expandedCve === cve.id;
                          return (
                            <AccordionItem key={cve.id} isExpanded={isOpen}>
                              <AccordionToggle
                                id={`cve-toggle-${cve.id}`}
                                onClick={() => setExpandedCve(isOpen ? '' : cve.id)}
                              >
                                <Flex
                                  justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                  alignItems={{ default: 'alignItemsCenter' }}
                                  flexWrap={{ default: 'wrap' }}
                                  spaceItems={{ default: 'spaceItemsSm' }}
                                >
                                  <FlexItem>
                                    <strong>{cve.id}</strong>
                                    {cve.name ? ` — ${cve.name}` : ''}
                                  </FlexItem>
                                  <FlexItem>
                                    <LabelGroup>
                                      {cve.severity && (
                                        <Label isCompact color={severityColor(cve.severity)}>
                                          {strings.enums.severity[cve.severity]}
                                        </Label>
                                      )}
                                      {cve.vex.found ? (
                                        <Label isCompact color="blue">
                                          VEX ({cve.vex.matched_products.length + cve.vex.other_products.length})
                                        </Label>
                                      ) : (
                                        <Label isCompact color="grey">
                                          VEX
                                        </Label>
                                      )}
                                    </LabelGroup>
                                  </FlexItem>
                                </Flex>
                              </AccordionToggle>
                              <AccordionContent id={`cve-content-${cve.id}`}>
                                {isOpen && <CveCard cve={cve} />}
                              </AccordionContent>
                            </AccordionItem>
                          );
                        })}
                      </Accordion>
                    </StackItem>
                  </>
                )}
              </Stack>
            </SidebarContent>

            <SidebarPanel className="spk-sidebar-panel">
              <Stack hasGutter>
                <StackItem>
                  <Card isCompact>
                    <CardTitle>
                      {strings.today.topics} ({allTopics.length})
                    </CardTitle>
                    <CardBody>
                      <List isPlain isBordered>
                        {allTopics.map((t) => (
                          <ListItem key={t.id}>
                            <Link to={buildHref(`/topic/${t.id}`)}>
                              <strong>{t.name}</strong>
                            </Link>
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
