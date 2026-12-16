import {
  Alert,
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
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { useReadiness } from '../lib/readiness';
import { isEffectiveSegment, orderTracksForSegment } from '../lib/resolution';
import { strings } from '../strings';

type TrackCategory = 'see-and-prevent' | 'protect-and-isolate' | 'detect-and-govern' | 'sovereignty-resilience-ai';

const CATEGORY_ORDER: TrackCategory[] = [
  'see-and-prevent',
  'protect-and-isolate',
  'detect-and-govern',
  'sovereignty-resilience-ai',
];

export function TracksPage() {
  const { catalog, filters, setSegment, buildHref } = useApp();
  const { learnedTracks } = useReadiness();
  const navigate = useNavigate();
  const [trackFilter, setTrackFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
  const orderedTracks = useMemo(
    () => (catalog ? orderTracksForSegment(catalog.tracks, filters.segment) : []),
    [catalog, filters.segment],
  );

  const hasCategories = useMemo(
    () => orderedTracks.some((t) => Boolean(t.category)),
    [orderedTracks],
  );

  const filteredTracks = useMemo(() => {
    const q = trackFilter.trim().toLowerCase();
    return orderedTracks.filter((t) => {
      if (selectedCategory && t.category !== selectedCategory) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.quote.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
    });
  }, [orderedTracks, trackFilter, selectedCategory]);

  if (!catalog) return null;

  const renderTrackCard = (track: (typeof orderedTracks)[number]) => {
    const isFeatured = Boolean(effSeg && track.featured_for?.includes(effSeg));
    const isReady = learnedTracks.includes(track.id);
    return (
      <GalleryItem key={track.id}>
        <Card
          isClickable
          isFullHeight
          className={`spk-clickable-card spk-track-card-big ${isFeatured ? 'spk-segment-selected' : ''}`}
        >
          <CardHeader
            selectableActions={{
              to: `#${buildHref(`/track/${track.id}`)}`,
              selectableActionId: `track-${track.id}`,
              selectableActionAriaLabelledby: `track-title-${track.id}`,
            }}
          >
            <CardTitle id={`track-title-${track.id}`} className="spk-track-title-big">
              {track.name}
            </CardTitle>
          </CardHeader>
          <CardBody>
            <p className="spk-track-quote-big">&ldquo;{track.quote}&rdquo;</p>
          </CardBody>
          <CardFooter>
            <Flex
              justifyContent={{ default: 'justifyContentSpaceBetween' }}
              alignItems={{ default: 'alignItemsCenter' }}
              flexWrap={{ default: 'wrap' }}
              spaceItems={{ default: 'spaceItemsSm' }}
            >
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
  };

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsFlexStart' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h1" size="3xl">
                    {strings.tracks.heroTitle}
                  </Title>
                  <Content>
                    <p>{strings.tracks.heroSubtitle}</p>
                  </Content>
                </FlexItem>
                <FlexItem>
                  <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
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
                </FlexItem>
              </Flex>
            </StackItem>

            {/* Step 1: Compact Customer Segment Selector */}
            <StackItem>
              <Title headingLevel="h2" size="lg" style={{ marginBottom: 'var(--pf-t--global--spacer--sm)' }}>
                {strings.tracks.segmentsHeading}
              </Title>
              <Gallery hasGutter minWidths={{ default: '185px' }}>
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
                        <CardBody>
                          <small>{seg.hint}</small>
                        </CardBody>
                      </Card>
                    </GalleryItem>
                  );
                })}
              </Gallery>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {/* Step 2: Big Conversation Tracks Header + Live Search + Topic Filter Pills */}
            <StackItem>
              <Flex
                justifyContent={{ default: 'justifyContentSpaceBetween' }}
                alignItems={{ default: 'alignItemsCenter' }}
                flexWrap={{ default: 'wrap' }}
                spaceItems={{ default: 'spaceItemsMd' }}
              >
                <FlexItem>
                  <Title headingLevel="h2" size="2xl">
                    {strings.tracks.tracksHeading} ({filteredTracks.length})
                  </Title>
                </FlexItem>
                <FlexItem style={{ flex: '1 1 340px', maxWidth: '480px' }}>
                  <SearchInput
                    aria-label={strings.tracks.filterPlaceholder}
                    placeholder={strings.tracks.filterPlaceholder}
                    value={trackFilter}
                    onChange={(_e, val) => setTrackFilter(val)}
                    onClear={() => setTrackFilter('')}
                    onSearch={(_e, val) => {
                      const trimmed = val.trim();
                      if (trimmed && filteredTracks.length === 0) {
                        navigate(buildHref('/search', { q: trimmed }));
                      }
                    }}
                  />
                </FlexItem>
              </Flex>
            </StackItem>

            {hasCategories && (
              <StackItem>
                <LabelGroup numLabels={10}>
                  <Label
                    color={!selectedCategory ? 'blue' : 'grey'}
                    onClick={() => setSelectedCategory('')}
                  >
                    {strings.tracks.allTopics} ({orderedTracks.length})
                  </Label>
                  {CATEGORY_ORDER.map((cat) => {
                    const cnt = orderedTracks.filter((t) => t.category === cat).length;
                    if (cnt === 0) return null;
                    return (
                      <Label
                        key={cat}
                        color={selectedCategory === cat ? 'blue' : 'grey'}
                        onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
                      >
                        {strings.tracks.categories[cat]} ({cnt})
                      </Label>
                    );
                  })}
                </LabelGroup>
              </StackItem>
            )}

            {filteredTracks.length === 0 ? (
              <StackItem>
                <Alert
                  isInline
                  variant="info"
                  title={strings.tracks.noMatchingTracks}
                  actionLinks={
                    trackFilter.trim() ? (
                      <Button
                        variant="link"
                        onClick={() => navigate(buildHref('/search', { q: trackFilter.trim() }))}
                      >
                        {strings.search.button}: &ldquo;{trackFilter.trim()}&rdquo; →
                      </Button>
                    ) : undefined
                  }
                />
              </StackItem>
            ) : hasCategories && !selectedCategory && !trackFilter.trim() ? (
              CATEGORY_ORDER.map((cat) => {
                const groupItems = filteredTracks.filter((t) => t.category === cat);
                if (groupItems.length === 0) return null;
                return (
                  <StackItem key={cat} style={{ marginTop: 'var(--pf-t--global--spacer--md)' }}>
                    <Stack hasGutter>
                      <StackItem>
                        <Title headingLevel="h3" size="xl">
                          {strings.tracks.categories[cat]}
                        </Title>
                      </StackItem>
                      <StackItem>
                        <Gallery hasGutter minWidths={{ default: '380px' }}>
                          {groupItems.map(renderTrackCard)}
                        </Gallery>
                      </StackItem>
                    </Stack>
                  </StackItem>
                );
              })
            ) : (
              <StackItem>
                <Gallery hasGutter minWidths={{ default: '380px' }}>
                  {filteredTracks.map(renderTrackCard)}
                </Gallery>
              </StackItem>
            )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
