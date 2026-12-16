import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Content,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  LabelGroup,
  PageSection,
  SearchInput,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { CheckCircleIcon } from '@patternfly/react-icons';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { useReadiness } from '../lib/readiness';
import { isEffectiveSegment, orderTracksForSegment } from '../lib/resolution';
import { strings } from '../strings';

export function TracksPage() {
  const { catalog, filters, setSegment, buildHref } = useApp();
  const { learnedTracks } = useReadiness();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  if (!catalog) return null;

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const orderedTracks = orderTracksForSegment(catalog.tracks, filters.segment);

  return (
    <>
      <PageSection className="pf-v6-theme-dark spk-hero-section">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="3xl">
                {strings.tracks.heroTitle}
              </Title>
            </StackItem>
            <StackItem>
              <Content>
                <p>{strings.tracks.heroSubtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Flex spaceItems={{ default: 'spaceItemsMd' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                <FlexItem className="spk-hero-search" style={{ flex: '1 1 360px' }}>
                  <SearchInput
                    aria-label={strings.search.label}
                    placeholder={strings.search.placeholder}
                    value={query}
                    onChange={(_e, val) => setQuery(val)}
                    onClear={() => setQuery('')}
                    onSearch={(_e, val) => {
                      const trimmed = val.trim();
                      if (trimmed) navigate(buildHref('/search', { q: trimmed }));
                    }}
                  />
                </FlexItem>
                <FlexItem>
                  <Button variant="primary" component={(props) => <Link {...props} to={buildHref('/prep')} />}>
                    {strings.home.prepCardCta}
                  </Button>
                </FlexItem>
                <FlexItem>
                  <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/practice')} />}>
                    {strings.home.practiceCardCta}
                  </Button>
                </FlexItem>
              </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h2" size="xl">
                {strings.tracks.segmentsHeading}
              </Title>
            </StackItem>
            <StackItem>
              <Gallery hasGutter minWidths={{ default: '210px' }}>
                {catalog.segments.map((seg) => {
                  const isSelected =
                    seg.id === 'cross-industry'
                      ? !filters.segment || filters.segment === 'cross-industry'
                      : filters.segment === seg.id;
                  return (
                    <GalleryItem key={seg.id}>
                      <Card
                        isSelectable
                        isSelected={isSelected}
                        isFullHeight
                        isCompact
                        className={`spk-clickable-card ${isSelected ? 'spk-segment-selected' : ''}`}
                      >
                        <CardHeader
                          selectableActions={{
                            variant: 'single',
                            name: 'segment-select',
                            selectableActionId: `seg-${seg.id}`,
                            selectableActionAriaLabelledby: `seg-title-${seg.id}`,
                            isChecked: isSelected,
                            onChange: () => setSegment(seg.id === 'cross-industry' ? '' : seg.id),
                          }}
                        >
                          <CardTitle id={`seg-title-${seg.id}`}>{seg.name}</CardTitle>
                        </CardHeader>
                        <CardBody>{seg.hint}</CardBody>
                      </Card>
                    </GalleryItem>
                  );
                })}
              </Gallery>
            </StackItem>

            <StackItem style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
              <Title headingLevel="h2" size="xl">
                {strings.tracks.tracksHeading}
              </Title>
            </StackItem>
            <StackItem>
              <Gallery hasGutter minWidths={{ default: '310px' }}>
                {orderedTracks.map((track) => {
                  const isFeatured = Boolean(effSeg && track.featured_for?.includes(effSeg));
                  const isReady = learnedTracks.includes(track.id);
                  return (
                    <GalleryItem key={track.id}>
                      <Card
                        isClickable
                        isFullHeight
                        className={`spk-clickable-card ${isFeatured ? 'spk-segment-selected' : ''}`}
                      >
                        <CardHeader
                          selectableActions={{
                            to: `#${buildHref(`/track/${track.id}`)}`,
                            selectableActionId: `track-${track.id}`,
                            selectableActionAriaLabelledby: `track-title-${track.id}`,
                          }}
                        >
                          <CardTitle id={`track-title-${track.id}`} className="spk-track-quote">
                            &ldquo;{track.quote}&rdquo;
                          </CardTitle>
                        </CardHeader>
                        <CardFooter>
                          <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                            <FlexItem>
                              <strong>{track.name}</strong>
                            </FlexItem>
                            <FlexItem>
                              <LabelGroup>
                                {isReady && (
                                  <Label isCompact color="green" icon={<CheckCircleIcon />}>
                                    {strings.common.markedReady}
                                  </Label>
                                )}
                                {isFeatured && (
                                  <Label isCompact color="blue">
                                    {strings.tracks.featuredBadge}
                                  </Label>
                                )}
                                <Label isCompact variant="outline">
                                  {track.question_count}{' '}
                                  {track.question_count === 1
                                    ? strings.tracks.questionCountSingular
                                    : strings.tracks.questionsCountSuffix}
                                </Label>
                              </LabelGroup>
                            </FlexItem>
                          </Flex>
                        </CardFooter>
                      </Card>
                    </GalleryItem>
                  );
                })}
              </Gallery>
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
