import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Checkbox,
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
  Spinner,
  Stack,
  StackItem,
  Title,
  ToggleGroup,
  ToggleGroupItem,
} from '@patternfly/react-core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MarkdownText } from '../components/MarkdownText';
import { useApp } from '../lib/context';
import { loadTrackPage } from '../lib/data';
import { isEffectiveSegment } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';

export function PrepBuilderPage() {
  const { catalog, filters, setSegment, toggleAudience, buildHref } = useApp();
  const [selectedTracks, setSelectedTracks] = useState<string[]>([]);
  const [loadedTracks, setLoadedTracks] = useState<BuiltTrackPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleTrack = (id: string) => {
    setSelectedTracks((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  useEffect(() => {
    let active = true;
    if (selectedTracks.length === 0) {
      setLoadedTracks([]);
      return;
    }
    setLoading(true);
    Promise.all(selectedTracks.map((id) => loadTrackPage(id)))
      .then((pages) => {
        if (active) {
          setLoadedTracks(pages);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTracks]);

  if (!catalog) return null;

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const segObj = effSeg ? catalog.segments.find((s) => s.id === effSeg) : undefined;

  const buildMarkdown = () => {
    const lines: string[] = [
      `# ${strings.prepBuilder.heading}${segObj ? ` — ${segObj.name}` : ''}`,
      '',
    ];
    for (const t of loadedTracks) {
      lines.push(`## ${t.name}`, `> ${t.quote}`, '');
      if (t.story) {
        lines.push(`**30s Pitch:** ${t.story.headline}`, `- Today: ${t.story.today}`, `- After: ${t.story.after}`, '');
      }
      if (t.discovery?.length) {
        lines.push('### Discovery questions');
        for (const d of t.discovery) lines.push(`- **Ask:** ${d.ask} _(Listen for: ${d.listen_for})_`);
        lines.push('');
      }
      if (t.objections?.length) {
        lines.push('### Top objections');
        for (const o of t.objections) lines.push(`- **They say:** "${o.they_say}" → **Reply:** ${o.reply}`);
        lines.push('');
      }
      if (t.gaps.length) {
        lines.push('### Honest boundaries');
        for (const g of t.gaps) lines.push(`- **${g.name}:** ${g.statement}`);
        lines.push('');
      }
    }
    return lines.join('\n');
  };

  const handleCopy = () => {
    void navigator.clipboard?.writeText(buildMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Flex
            justifyContent={{ default: 'justifyContentSpaceBetween' }}
            alignItems={{ default: 'alignItemsFlexStart' }}
            flexWrap={{ default: 'wrap' }}
            spaceItems={{ default: 'spaceItemsMd' }}
          >
            <FlexItem>
              <Title headingLevel="h1" size="2xl">
                {strings.prepBuilder.heading}
              </Title>
              <Content>
                <p>{strings.prepBuilder.subtitle}</p>
              </Content>
            </FlexItem>
            {loadedTracks.length > 0 && (
              <FlexItem className="spk-no-print">
                <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                  <FlexItem>
                    <Button variant="primary" onClick={() => window.print()}>
                      {strings.common.print}
                    </Button>
                  </FlexItem>
                  <FlexItem>
                    <Button variant="secondary" onClick={handleCopy}>
                      {copied ? strings.common.copied : strings.common.copyAsMarkdown}
                    </Button>
                  </FlexItem>
                </Flex>
              </FlexItem>
            )}
          </Flex>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem className="spk-no-print">
              <Card>
                <CardBody>
                  <Stack hasGutter>
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.prepBuilder.step1}
                      </Title>
                      <LabelGroup>
                        {catalog.segments.map((s) => (
                          <Label
                            key={s.id}
                            color={filters.segment === s.id ? 'blue' : 'grey'}
                            onClick={() => setSegment(s.id === 'cross-industry' ? '' : s.id)}
                          >
                            {s.name}
                          </Label>
                        ))}
                      </LabelGroup>
                    </StackItem>

                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.prepBuilder.step2}
                      </Title>
                      <ToggleGroup aria-label={strings.prepBuilder.step2}>
                        {catalog.audiences.map((a) => (
                          <ToggleGroupItem
                            key={a.id}
                            text={a.name}
                            buttonId={`prep-aud-${a.id}`}
                            isSelected={filters.audiences.includes(a.id)}
                            onChange={() => toggleAudience(a.id)}
                          />
                        ))}
                      </ToggleGroup>
                    </StackItem>

                    <StackItem>
                      <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                        <FlexItem>
                          <Title headingLevel="h2" size="lg">
                            {strings.prepBuilder.step3}
                          </Title>
                        </FlexItem>
                        <FlexItem>
                          <Label color="blue" isCompact>
                            {selectedTracks.length} / 3 {strings.prepBuilder.selectedCount}
                          </Label>
                        </FlexItem>
                      </Flex>
                      <Gallery hasGutter minWidths={{ default: '260px' }}>
                        {catalog.tracks.map((t) => {
                          const checked = selectedTracks.includes(t.id);
                          const featured = effSeg && t.featured_for?.includes(effSeg);
                          return (
                            <GalleryItem key={t.id}>
                              <Card isCompact className={checked ? 'spk-segment-selected' : undefined}>
                                <CardHeader>
                                  <Checkbox
                                    id={`prep-track-${t.id}`}
                                    label={t.name}
                                    isChecked={checked}
                                    onChange={() => toggleTrack(t.id)}
                                  />
                                </CardHeader>
                                <CardBody>
                                  <small>&ldquo;{t.quote}&rdquo;</small>
                                  {featured && (
                                    <div>
                                      <Label color="blue" isCompact>
                                        {strings.tracks.featuredBadge}
                                      </Label>
                                    </div>
                                  )}
                                </CardBody>
                              </Card>
                            </GalleryItem>
                          );
                        })}
                      </Gallery>
                    </StackItem>
                  </Stack>
                </CardBody>
              </Card>
            </StackItem>

            {selectedTracks.length === 0 && (
              <StackItem>
                <Alert isInline variant="info" title={strings.prepBuilder.emptyTracksNote} />
              </StackItem>
            )}

            {loading && (
              <StackItem>
                <Spinner aria-label={strings.loading} />
              </StackItem>
            )}

            {loadedTracks.map((t) => (
              <StackItem key={t.id}>
                <Card>
                  <CardTitle>
                    <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                      <FlexItem>
                        <Link to={buildHref(`/track/${t.id}`)}>{t.name}</Link>
                      </FlexItem>
                      <FlexItem className="spk-no-print">
                        <Button
                          variant="link"
                          component={(props) => <Link {...props} to={buildHref(`/prep/${t.id}`)} />}
                        >
                          {strings.prepSheet.heading} →
                        </Button>
                      </FlexItem>
                    </Flex>
                  </CardTitle>
                  <CardBody>
                    <Stack hasGutter>
                      {effSeg && t.segment_notes?.[effSeg] && (
                        <StackItem>
                          <Alert isInline variant="custom" title={segObj?.name ?? effSeg}>
                            {t.segment_notes[effSeg]}
                          </Alert>
                        </StackItem>
                      )}
                      {t.story && (
                        <StackItem>
                          <div className="spk-callout">
                            <strong>{t.story.headline}</strong>
                            <div>
                              <strong>{strings.prepSheet.storyToday}:</strong> {t.story.today}
                            </div>
                            <div>
                              <strong>{strings.prepSheet.storyAfter}:</strong> {t.story.after}
                            </div>
                          </div>
                        </StackItem>
                      )}
                      {t.discovery && t.discovery.length > 0 && (
                        <StackItem>
                          <Title headingLevel="h3" size="md">
                            {strings.trackPage.discoveryHeading}
                          </Title>
                          <List>
                            {t.discovery.map((d, i) => (
                              <ListItem key={i}>
                                <strong>{d.ask}</strong> — <em>{strings.trackPage.discoveryListenFor}:</em> {d.listen_for}
                              </ListItem>
                            ))}
                          </List>
                        </StackItem>
                      )}
                      {t.objections && t.objections.length > 0 && (
                        <StackItem>
                          <Title headingLevel="h3" size="md">
                            {strings.trackPage.objectionsHeading}
                          </Title>
                          <List>
                            {t.objections.map((o, i) => (
                              <ListItem key={i}>
                                <strong>&ldquo;{o.they_say}&rdquo;</strong> → {o.reply}
                              </ListItem>
                            ))}
                          </List>
                        </StackItem>
                      )}
                      {t.questions.slice(0, 3).map((q) => (
                        <StackItem key={q.id}>
                          <strong>{q.text}</strong>
                          <MarkdownText text={q.say_it_like_this ?? q.answer} />
                        </StackItem>
                      ))}
                      {t.gaps.length > 0 && (
                        <StackItem>
                          <Title headingLevel="h3" size="md">
                            {strings.prepSheet.sayItHonestlyHeading}
                          </Title>
                          <List>
                            {t.gaps.map((g) => (
                              <ListItem key={g.id}>
                                <strong>{g.name}:</strong> {g.statement}
                              </ListItem>
                            ))}
                          </List>
                        </StackItem>
                      )}
                    </Stack>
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
