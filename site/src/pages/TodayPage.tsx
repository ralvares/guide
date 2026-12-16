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
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CveCard } from '../components/CveCard';
import { NewsAccordionList } from '../components/NewsAccordionList';
import { useApp } from '../lib/context';
import { loadToday } from '../lib/data';
import { useReadiness } from '../lib/readiness';
import { strings } from '../strings';
import type { BuiltToday } from '../types/generated';

const HOT_NEWS_LIMIT = 3;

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
  const { catalog, buildHref } = useApp();
  const { learnedTracks, masteredCards } = useReadiness();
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

  const hotNewsEntries = useMemo(() => {
    const items = [...(today?.items ?? [])].sort((a, b) => b.date.localeCompare(a.date));
    const highHeat = items.filter((item) => item.heat === 'high');
    const selected = (highHeat.length > 0 ? highHeat : items).slice(0, HOT_NEWS_LIMIT);
    return selected.map((item) => ({ item, archived: false }));
  }, [today]);

  const totalNewsCount = (today?.items?.length ?? 0) + (today?.archived_items?.length ?? 0);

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
  const learnedSet = new Set(learnedTracks);
  const orderedTracks = [...catalog.tracks].sort((a, b) => a.order - b.order);
  const nextTrack = orderedTracks.find((t) => !learnedSet.has(t.id));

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
              <Gallery hasGutter minWidths={{ default: '240px' }}>
                <GalleryItem>
                  <Card isCompact isFullHeight className="spk-hero-card">
                    <CardTitle>{strings.home.learnCardTitle}</CardTitle>
                    <CardBody>
                      <Content>
                        <p>{strings.home.learnCardBody}</p>
                        {nextTrack && (
                          <p style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                            <strong>{strings.home.learnNextUpLabel}:</strong> {nextTrack.name}
                          </p>
                        )}
                      </Content>
                      <Label color={nextTrack ? 'blue' : 'green'} isCompact>
                        {nextTrack
                          ? `${learnedTracks.length} / ${catalog.tracks.length} ${strings.home.tracksReadyProgress}`
                          : strings.home.learnAllDone}
                      </Label>
                    </CardBody>
                    <CardFooter>
                      <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsMd' }} flexWrap={{ default: 'wrap' }}>
                        <FlexItem>
                          <Button
                            variant="primary"
                            component={(props) => (
                              <Link {...props} to={buildHref(nextTrack ? `/track/${nextTrack.id}` : '/tracks')} />
                            )}
                          >
                            {nextTrack
                              ? `${learnedTracks.length > 0 ? strings.home.learnContinuePrefix : strings.home.learnStartPrefix} ${nextTrack.name}`
                              : strings.home.learnCardCta}
                          </Button>
                        </FlexItem>
                        {nextTrack && (
                          <FlexItem>
                            <Button
                              variant="link"
                              isInline
                              component={(props) => <Link {...props} to={buildHref('/tracks')} />}
                            >
                              {strings.home.learnBrowseAll} ({catalog.tracks.length})
                            </Button>
                          </FlexItem>
                        )}
                      </Flex>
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

                <GalleryItem>
                  <Card isCompact isFullHeight className="spk-hero-card">
                    <CardTitle>{strings.home.labsCardTitle}</CardTitle>
                    <CardBody>
                      <Content>
                        <p>{strings.home.labsCardBody}</p>
                      </Content>
                    </CardBody>
                    <CardFooter>
                      <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/labs')} />}>
                        {strings.home.labsCardCta}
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
                    {strings.today.pulseHeading}
                  </Title>
                </StackItem>

                {hotNewsEntries.length === 0 ? (
                  <StackItem>
                    <Alert isInline variant="info" title={strings.today.noCurrentNews} />
                  </StackItem>
                ) : (
                  <>
                    <StackItem>
                      <NewsAccordionList
                        entries={hotNewsEntries}
                        expandedNews={expandedNews}
                        onToggle={setExpandedNews}
                        topicMap={topicMap}
                      />
                    </StackItem>
                    {totalNewsCount > hotNewsEntries.length && (
                      <StackItem>
                        <Button
                          variant="link"
                          isInline
                          component={(props) => <Link {...props} to={buildHref('/news')} />}
                        >
                          {strings.today.moreNewsBtn} →
                        </Button>
                      </StackItem>
                    )}
                  </>
                )}

                {sortedCves.length > 0 && (
                  <>
                    <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                      <Title headingLevel="h2" size="xl">
                        {strings.today.areWeAffectedHeading}
                      </Title>
                    </StackItem>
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
