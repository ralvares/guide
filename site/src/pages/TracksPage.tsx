import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Content,
  Gallery,
  GalleryItem,
  Label,
  PageSection,
  SearchInput,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { orderTracksForSegment } from '../lib/resolution';
import { strings } from '../strings';

export function TracksPage() {
  const { catalog, filters, setSegment, buildHref } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  if (!catalog) return null;

  const orderedTracks = orderTracksForSegment(catalog.tracks, filters.segment);

  return (
    <>
      <PageSection className="pf-v6-theme-dark">
        <Stack hasGutter>
          <StackItem>
            <Title headingLevel="h1" size="2xl">
              {strings.tracks.heroTitle}
            </Title>
          </StackItem>
          <StackItem>
            <Content>
              <p>{strings.tracks.heroSubtitle}</p>
            </Content>
          </StackItem>
          <StackItem>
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
          </StackItem>
        </Stack>
      </PageSection>

      <PageSection>
        <Stack hasGutter>
          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.tracks.segmentsHeading}
            </Title>
          </StackItem>
          <StackItem>
            <Gallery hasGutter minWidths={{ default: '240px' }}>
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
                      className="spk-clickable-card"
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

          <StackItem>
            <Title headingLevel="h2" size="lg">
              {strings.tracks.tracksHeading}
            </Title>
          </StackItem>
          <StackItem>
            <Gallery hasGutter minWidths={{ default: '280px' }}>
              {orderedTracks.map((track) => (
                <GalleryItem key={track.id}>
                  <Card
                    isClickable
                    isFullHeight
                    className="spk-clickable-card"
                  >
                    <CardHeader
                      selectableActions={{
                        to: `#${buildHref(`/track/${track.id}`)}`,
                        selectableActionId: `track-${track.id}`,
                        selectableActionAriaLabelledby: `track-title-${track.id}`,
                      }}
                    >
                      <CardTitle id={`track-title-${track.id}`}>&ldquo;{track.quote}&rdquo;</CardTitle>
                    </CardHeader>
                    <CardFooter>
                      <span>{track.name}</span>{' '}
                      <Label isCompact variant="outline">
                        {track.question_count}{' '}
                        {track.question_count === 1
                          ? strings.tracks.questionCountSingular
                          : strings.tracks.questionsCountSuffix}
                      </Label>
                    </CardFooter>
                  </Card>
                </GalleryItem>
              ))}
            </Gallery>
          </StackItem>
        </Stack>
      </PageSection>
    </>
  );
}
