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
  Flex,
  FlexItem,
  Label,
  List,
  ListItem,
  PageSection,
  Progress,
  ProgressSize,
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
import { MarkdownText } from '../components/MarkdownText';
import { NewsAccordionList } from '../components/NewsAccordionList';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadFlashcards, loadToday } from '../lib/data';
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
  const [validCardIds, setValidCardIds] = useState<Set<string> | null>(null);

  useEffect(() => {
    if (masteredCards.length === 0) return;
    let active = true;
    loadFlashcards()
      .then((fc) => {
        if (active) setValidCardIds(new Set((fc.cards ?? []).map((c) => c.id)));
      })
      .catch(() => {
        if (active) setValidCardIds(new Set());
      });
    return () => {
      active = false;
    };
  }, [masteredCards.length]);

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

  const dailyConcept = useMemo(() => {
    const pool = today?.one_thing_a_day ?? [];
    if (pool.length === 0) return null;
    const daySeed = Number((today?.built_date ?? '2026-01-01').replace(/\D/g, '')) || 1;
    return pool[daySeed % pool.length];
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
    return <PageErrorState message={error} />;
  }

  const topicMap = new Map(catalog.topics.map((t) => [t.id, t.name]));
  const sortedCves = [...today.cves].sort(compareCveNewestFirst);
  const allTopics = [...catalog.topics].sort((a, b) => a.name.localeCompare(b.name));
  const validTrackIds = new Set(catalog.tracks.map((t) => t.id));
  const learnedSet = new Set(learnedTracks.filter((id) => validTrackIds.has(id)));
  const orderedTracks = [...catalog.tracks].sort((a, b) => a.order - b.order);
  const nextTrack = orderedTracks.find((t) => !learnedSet.has(t.id));
  const validMasteredCount = validCardIds ? masteredCards.filter((id) => validCardIds.has(id)).length : 0;
  const trackPct =
    catalog.tracks.length > 0 ? Math.min(100, Math.round((learnedSet.size / catalog.tracks.length) * 100)) : 0;

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.today.heading}
              </Title>
              <Content>
                <p className="spk-prose">{strings.home.heroSubtitle}</p>
              </Content>
            </StackItem>

            {/* Primary Guided Learning Progression Bar */}
            <StackItem>
              <div className="spk-why-box">
                <Flex
                  justifyContent={{ default: 'justifyContentSpaceBetween' }}
                  alignItems={{ default: 'alignItemsCenter' }}
                  flexWrap={{ default: 'wrap' }}
                  spaceItems={{ default: 'spaceItemsMd' }}
                >
                  <FlexItem style={{ flex: '1 1 320px' }}>
                    <div className="spk-step-label">
                      {nextTrack
                        ? `${strings.home.learnNextUpLabel} · ${learnedSet.size} / ${catalog.tracks.length} ${strings.home.tracksReadyProgress}`
                        : strings.home.learnAllDone}
                    </div>
                    <div style={{ fontSize: 'var(--pf-t--global--font--size--lg)', fontWeight: 'var(--pf-t--global--font--weight--heading--default)' }}>
                      {nextTrack ? nextTrack.name : strings.home.learnCardTitle}
                    </div>
                    {nextTrack && (
                      <p className="spk-prose" style={{ margin: '4px 0 var(--pf-t--global--spacer--sm) 0', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                        &ldquo;{nextTrack.quote}&rdquo;
                      </p>
                    )}
                    <div style={{ maxWidth: '340px' }}>
                      <Progress value={trackPct} size={ProgressSize.sm} aria-label={strings.home.tracksReadyProgress} />
                    </div>
                  </FlexItem>
                  <FlexItem>
                    <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                      <FlexItem>
                        <Button
                          variant="primary"
                          component={(props) => (
                            <Link {...props} to={buildHref(nextTrack ? `/track/${nextTrack.id}` : '/tracks')} />
                          )}
                        >
                          {nextTrack
                            ? `${learnedSet.size > 0 ? strings.home.learnContinuePrefix : strings.home.learnStartPrefix} ${nextTrack.name} →`
                            : `${strings.home.learnCardCta} →`}
                        </Button>
                      </FlexItem>
                      <FlexItem>
                        <Button
                          variant="link"
                          isInline
                          component={(props) => <Link {...props} to={buildHref('/tracks')} />}
                        >
                          {strings.home.learnBrowseAll} ({catalog.tracks.length})
                        </Button>
                      </FlexItem>
                    </Flex>
                  </FlexItem>
                </Flex>
              </div>
            </StackItem>

            {/* Quiet, lightweight 4-way learning & prep shortcuts */}
            <StackItem>
              <div className="spk-quick-paths">
                <Link to={buildHref('/prep')} className="spk-quick-path-link">
                  <strong>{strings.home.prepCardTitle}</strong>
                  <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                    {strings.home.prepCardBody}
                  </div>
                </Link>
                <Link to={buildHref('/practice')} className="spk-quick-path-link">
                  <strong>{strings.home.practiceCardTitle}</strong>
                  <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                    {validMasteredCount > 0
                      ? `${validMasteredCount} ${strings.home.cardsMasteredProgress}`
                      : strings.home.practiceCardBody}
                  </div>
                </Link>
                <Link to={buildHref('/labs')} className="spk-quick-path-link">
                  <strong>{strings.home.labsCardTitle}</strong>
                  <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                    {strings.home.labsCardBody}
                  </div>
                </Link>
                <Link to={buildHref('/frameworks')} className="spk-quick-path-link">
                  <strong>{strings.frameworksPage.heading}</strong>
                  <div style={{ marginTop: '4px', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                    {catalog.frameworks.length} frameworks &amp; {catalog.regulations.length} regulations in plain English.
                  </div>
                </Link>
              </div>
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
                    <Alert component="div" isInline variant="info" title={strings.today.noCurrentNews} />
                  </StackItem>
                ) : (
                  <StackItem>
                    <NewsAccordionList
                      entries={hotNewsEntries}
                      expandedNews={expandedNews}
                      onToggle={setExpandedNews}
                      topicMap={topicMap}
                    />
                  </StackItem>
                )}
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

                {sortedCves.length > 0 && (
                  <>
                    <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                      <Title headingLevel="h2" size="xl">
                        {strings.today.areWeAffectedHeading}
                      </Title>
                      <Content>
                        <p className="spk-prose" style={{ color: 'var(--pf-t--global--text--color--subtle)', marginTop: 'var(--pf-t--global--spacer--xs)' }}>
                          <strong>{strings.today.areWeAffectedScopeTitle}.</strong>{' '}
                          {strings.today.areWeAffectedScopeBody}{' '}
                          <a
                            href={strings.today.areWeAffectedCveDbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {strings.today.areWeAffectedCveDbLink} <ExternalLinkAltIcon />
                          </a>
                          .
                        </p>
                      </Content>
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
                                <span className="spk-toggle-row">
                                  <span>
                                    <strong>{cve.id}</strong>
                                    {cve.name ? ` — ${cve.name}` : ''}
                                  </span>
                                  <span className="spk-inline-labels">
                                    {cve.severity && (
                                      <Label isCompact color={severityColor(cve.severity)}>
                                        {strings.enums.severity[cve.severity]}
                                      </Label>
                                    )}
                                    {cve.vex.found ? (
                                      <Label isCompact variant="outline">
                                        VEX ({cve.vex.matched_products.length + cve.vex.other_products.length})
                                      </Label>
                                    ) : (
                                      <Label isCompact color="grey">
                                        VEX
                                      </Label>
                                    )}
                                  </span>
                                </span>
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
                {dailyConcept && (
                  <StackItem>
                    <Card isCompact>
                      <CardTitle>{strings.today.oneThingADay}</CardTitle>
                      <CardBody>
                        <p style={{ margin: '0 0 6px 0' }}>
                          <strong>{dailyConcept.title}</strong>
                        </p>
                        <div style={{ margin: '0 0 var(--pf-t--global--spacer--sm) 0', fontSize: 'var(--pf-t--global--font--size--sm)', color: 'var(--pf-t--global--text--color--subtle)', lineHeight: 1.5 }}>
                          <MarkdownText text={dailyConcept.summary} highlightGlossary={false} />
                        </div>
                        <Link to={buildHref(dailyConcept.route)}>
                          {strings.common.openFullAnswer} →
                        </Link>
                      </CardBody>
                    </Card>
                  </StackItem>
                )}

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
