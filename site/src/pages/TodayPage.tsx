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
  Sidebar,
  SidebarContent,
  SidebarPanel,
  Spinner,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { useEffect, useState } from 'react';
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
  const dayNumber = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const dailyCard =
    today.one_thing_a_day.length > 0
      ? today.one_thing_a_day[dayNumber % today.one_thing_a_day.length]
      : null;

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
                    {strings.today.pulseHeading} ({today.items.length})
                  </Title>
                </StackItem>

                {today.items.length === 0 ? (
                  <StackItem>
                    <Alert isInline variant="info" title={strings.today.noCurrentNews} />
                  </StackItem>
                ) : (
                  <StackItem>
                    <Accordion asDefinitionList={false} isBordered displaySize="lg">
                      {today.items.map((item) => {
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
                                  <LabelGroup>
                                    <Label color={heatColor(item.heat)} isCompact>
                                      {strings.enums.heat[item.heat]}
                                    </Label>
                                    {firstTopicId && (
                                      <Label color="blue" isCompact>
                                        {topicMap.get(firstTopicId) ?? firstTopicId}
                                      </Label>
                                    )}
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
                                      <strong>{strings.today.sayPrefix}</strong> {talkTrack}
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
                    <CardTitle>{strings.today.oneThingADay}</CardTitle>
                    <CardBody>
                      {dailyCard ? (
                        <Stack hasGutter>
                          <StackItem>
                            <Link to={buildHref(dailyCard.route)}>
                              <strong>{dailyCard.title}</strong>
                            </Link>
                          </StackItem>
                          <StackItem>
                            <MarkdownText text={dailyCard.summary} />
                          </StackItem>
                        </Stack>
                      ) : (
                        <Content>
                          <p>{strings.today.noOneThing}</p>
                        </Content>
                      )}
                    </CardBody>
                  </Card>
                </StackItem>

                {sortedCves.length > 0 && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.today.cvesInTheNews}</CardTitle>
                      <CardBody>
                        <List isPlain>
                          {sortedCves.map((cve) => (
                            <ListItem key={cve.id}>
                              <Link to={buildHref(`/cve/${cve.id}`)}>
                                {cve.id}
                                {cve.name ? ` (${cve.name})` : ''}
                              </Link>
                            </ListItem>
                          ))}
                        </List>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

                <StackItem>
                  <Card isCompact>
                    <CardTitle>{strings.today.topics}</CardTitle>
                    <CardBody>
                      <LabelGroup>
                        {today.topics.map((t) => (
                          <Label
                            key={t.id}
                            color="blue"
                            onClick={() => navigate(buildHref(`/topic/${t.id}`))}
                          >
                            {t.name}
                          </Label>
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
