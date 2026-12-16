import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Checkbox,
  Content,
  DataList,
  DataListCell,
  DataListItem,
  DataListItemCells,
  DataListItemRow,
  EmptyState,
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  PageSection,
  Radio,
  SearchInput,
  Sidebar,
  SidebarContent,
  SidebarPanel,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import MiniSearch from 'minisearch';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApp } from '../lib/context';
import { buildSuggestIssueUrl, loadSearchIndexJson } from '../lib/data';
import { isEffectiveSegment } from '../lib/resolution';
import { strings } from '../strings';

interface SearchDoc {
  id: string;
  type: string;
  title: string;
  text: string;
  route: string;
  official_url: string;
  segments: string;
  score: number;
}

const ALL_TYPES = [
  'control',
  'regulation',
  'question',
  'capability',
  'feature',
  'demo',
  'news',
  'cve',
  'track',
  'topic',
  'term',
  'resource',
] as const;

let cachedIndexPromise: Promise<MiniSearch<SearchDoc>> | null = null;

function getSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = loadSearchIndexJson().then((raw) =>
      MiniSearch.loadJSON<SearchDoc>(JSON.stringify(raw), {
        fields: ['title', 'aliases', 'tags', 'text'],
        storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text'],
      }),
    );
  }
  return cachedIndexPromise;
}

export function SearchPage() {
  const { meta, catalog, filters, setSegment, buildHref } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') ?? '';
  const typeParam = searchParams.get('type') ?? '';

  const [inputVal, setInputVal] = useState(queryParam);
  const [index, setIndex] = useState<MiniSearch<SearchDoc> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedTypes = useMemo(() => {
    if (!typeParam) return new Set<string>(ALL_TYPES);
    return new Set(typeParam.split(',').filter(Boolean));
  }, [typeParam]);

  useEffect(() => {
    setInputVal(queryParam);
  }, [queryParam]);

  useEffect(() => {
    let active = true;
    getSearchIndex()
      .then((idx) => {
        if (active) setIndex(idx);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo<SearchDoc[]>(() => {
    if (!index || !queryParam.trim()) return [];
    const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
    const hits = index.search(queryParam.trim(), {
      boost: { title: 4, aliases: 4, tags: 2, text: 1 },
      prefix: true,
      fuzzy: 0.2,
      boostDocument: (_id, _term, stored) => {
        if (effSeg && stored?.type === 'question') {
          const segs = String(stored.segments ?? '').split(',').filter(Boolean);
          if (segs.includes(effSeg)) return 1.5;
        }
        return 1;
      },
    }) as unknown as SearchDoc[];
    return hits.filter((h) => selectedTypes.has(h.type));
  }, [index, queryParam, filters.segment, selectedTypes]);

  const toggleType = (t: string) => {
    const next = new Set(selectedTypes);
    if (next.has(t)) next.delete(t);
    else next.add(t);
    const qs = new URLSearchParams(searchParams);
    if (next.size === 0 || next.size === ALL_TYPES.length) qs.delete('type');
    else qs.set('type', [...next].join(','));
    setSearchParams(qs, { replace: true });
  };

  const runSearch = (val: string) => {
    const qs = new URLSearchParams(searchParams);
    if (val.trim()) qs.set('q', val.trim());
    else qs.delete('q');
    setSearchParams(qs, { replace: true });
  };

  const controlsGroup = results.filter((r) => r.type === 'control' || r.type === 'regulation');
  const questionsGroup = results.filter((r) => r.type === 'question');
  const capsGroup = results.filter((r) => r.type === 'capability' || r.type === 'feature');
  const demosGroup = results.filter((r) => r.type === 'demo');
  const newsGroup = results.filter((r) => r.type === 'news' || r.type === 'cve');
  const otherGroup = results.filter((r) => ['track', 'topic', 'term', 'resource'].includes(r.type));
  const bestControl = controlsGroup[0];

  const suggestQ = buildSuggestIssueUrl(meta, 'add-question.yml', { question: queryParam });
  const suggestN = buildSuggestIssueUrl(meta, 'suggest-news.yml');

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.search.title}
              </Title>
            </StackItem>
            <StackItem>
              <div className="spk-hero-search">
                <SearchInput
                  aria-label={strings.search.label}
                  placeholder={strings.search.placeholder}
                  value={inputVal}
                  onChange={(_e, val) => setInputVal(val)}
                  onClear={() => {
                    setInputVal('');
                    runSearch('');
                  }}
                  onSearch={(_e, val) => runSearch(val)}
                />
              </div>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>

        {error && (
          <StackItem>
            <Alert isInline variant="danger" title={strings.errorTitle}>
              {error}
            </Alert>
          </StackItem>
        )}

        <StackItem>
          <Sidebar hasGutter>
            <SidebarPanel>
              <Stack hasGutter>
                <StackItem>
                  <Title headingLevel="h2" size="md">
                    {strings.search.typeFilterLabel}
                  </Title>
                  {ALL_TYPES.map((t) => (
                    <Checkbox
                      key={t}
                      id={`filter-type-${t}`}
                      label={t}
                      isChecked={selectedTypes.has(t)}
                      onChange={() => toggleType(t)}
                    />
                  ))}
                </StackItem>
                {catalog && (
                  <StackItem>
                    <Title headingLevel="h2" size="md">
                      {strings.search.segmentFilterLabel}
                    </Title>
                    <Radio
                      id="search-seg-all"
                      name="search-seg"
                      label={strings.search.allSegments}
                      isChecked={!isEffectiveSegment(filters.segment)}
                      onChange={() => setSegment('')}
                    />
                    {catalog.segments
                      .filter((s) => s.id !== 'cross-industry')
                      .map((s) => (
                        <Radio
                          key={s.id}
                          id={`search-seg-${s.id}`}
                          name="search-seg"
                          label={s.name}
                          isChecked={filters.segment === s.id}
                          onChange={() => setSegment(s.id)}
                        />
                      ))}
                  </StackItem>
                )}
              </Stack>
            </SidebarPanel>

            <SidebarContent>
              {!index ? (
                <Spinner aria-label={strings.loading} />
              ) : !queryParam.trim() ? (
                <Content>
                  <p>{strings.search.placeholder}</p>
                </Content>
              ) : results.length === 0 ? (
                <EmptyState titleText={strings.search.emptyTitle} headingLevel="h2">
                  <EmptyStateBody>{strings.search.emptyBody}</EmptyStateBody>
                  <EmptyStateFooter>
                    <EmptyStateActions>
                      {suggestQ ? (
                        <Button variant="primary" component="a" href={suggestQ} target="_blank" rel="noopener noreferrer">
                          {strings.search.suggestQuestion}
                        </Button>
                      ) : (
                        <Button variant="primary" component={(props) => <Link {...props} to={buildHref('/contribute')} />}>
                          {strings.search.suggestQuestion}
                        </Button>
                      )}
                      {suggestN ? (
                        <Button variant="secondary" component="a" href={suggestN} target="_blank" rel="noopener noreferrer">
                          {strings.search.suggestNews}
                        </Button>
                      ) : (
                        <Button variant="secondary" component={(props) => <Link {...props} to={buildHref('/contribute')} />}>
                          {strings.search.suggestNews}
                        </Button>
                      )}
                    </EmptyStateActions>
                  </EmptyStateFooter>
                </EmptyState>
              ) : (
                <Stack hasGutter>
                  {bestControl && (
                    <StackItem>
                      <Card>
                        <CardTitle>
                          <Label color="blue" isCompact>
                            {strings.search.bestControlMatch}
                          </Label>{' '}
                          <Link to={buildHref(bestControl.route)}>{bestControl.title}</Link>
                        </CardTitle>
                        <CardBody>{bestControl.text}</CardBody>
                        {bestControl.official_url && (
                          <CardFooter>
                            <a href={bestControl.official_url} target="_blank" rel="noopener noreferrer">
                              {strings.search.officialDocs} <ExternalLinkAltIcon />
                            </a>
                          </CardFooter>
                        )}
                      </Card>
                    </StackItem>
                  )}

                  {controlsGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.controls}
                      </Title>
                      <DataList aria-label={strings.search.groups.controls} isCompact>
                        {controlsGroup.map((r) => (
                          <DataListItem key={r.id}>
                            <DataListItemRow>
                              <DataListItemCells
                                dataListCells={[
                                  <DataListCell key="main">
                                    <Link to={buildHref(r.route)}>
                                      <strong>{r.title}</strong>
                                    </Link>
                                    <div>{r.text}</div>
                                  </DataListCell>,
                                  <DataListCell key="url" isFilled={false}>
                                    {r.official_url && (
                                      <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                        {strings.search.officialDocs} <ExternalLinkAltIcon />
                                      </a>
                                    )}
                                  </DataListCell>,
                                ]}
                              />
                            </DataListItemRow>
                          </DataListItem>
                        ))}
                      </DataList>
                    </StackItem>
                  )}

                  {newsGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.news}
                      </Title>
                      <DataList aria-label={strings.search.groups.news} isCompact>
                        {newsGroup.map((r) => (
                          <DataListItem key={r.id}>
                            <DataListItemRow>
                              <DataListItemCells
                                dataListCells={[
                                  <DataListCell key="main">
                                    <Label isCompact color={r.type === 'cve' ? 'red' : 'blue'}>
                                      {r.type}
                                    </Label>{' '}
                                    <Link to={buildHref(r.route)}>
                                      <strong>{r.title}</strong>
                                    </Link>
                                    <div>{r.text}</div>
                                  </DataListCell>,
                                ]}
                              />
                            </DataListItemRow>
                          </DataListItem>
                        ))}
                      </DataList>
                    </StackItem>
                  )}

                  {questionsGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.questions}
                      </Title>
                      <DataList aria-label={strings.search.groups.questions} isCompact>
                        {questionsGroup.map((r) => (
                          <DataListItem key={r.id}>
                            <DataListItemRow>
                              <DataListItemCells
                                dataListCells={[
                                  <DataListCell key="main">
                                    <Link to={buildHref(r.route)}>
                                      <strong>{r.title}</strong>
                                    </Link>
                                    <div>{r.text}</div>
                                  </DataListCell>,
                                ]}
                              />
                            </DataListItemRow>
                          </DataListItem>
                        ))}
                      </DataList>
                    </StackItem>
                  )}

                  {capsGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.capabilities}
                      </Title>
                      <Gallery hasGutter minWidths={{ default: '240px' }}>
                        {capsGroup.map((r) => (
                          <GalleryItem key={r.id}>
                            <Card isCompact isFullHeight>
                              <CardTitle>
                                <Link to={buildHref(r.route)}>{r.title}</Link>
                              </CardTitle>
                              <CardBody>{r.text}</CardBody>
                              {r.official_url && (
                                <CardFooter>
                                  <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                    {strings.search.officialDocs} <ExternalLinkAltIcon />
                                  </a>
                                </CardFooter>
                              )}
                            </Card>
                          </GalleryItem>
                        ))}
                      </Gallery>
                    </StackItem>
                  )}

                  {demosGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.demos}
                      </Title>
                      <DataList aria-label={strings.search.groups.demos} isCompact>
                        {demosGroup.map((r) => (
                          <DataListItem key={r.id}>
                            <DataListItemRow>
                              <DataListItemCells
                                dataListCells={[
                                  <DataListCell key="main">
                                    <Link to={buildHref(r.route)}>
                                      <strong>{r.title}</strong>
                                    </Link>
                                    <div>{r.text}</div>
                                  </DataListCell>,
                                ]}
                              />
                            </DataListItemRow>
                          </DataListItem>
                        ))}
                      </DataList>
                    </StackItem>
                  )}

                  {otherGroup.length > 0 && (
                    <StackItem>
                      <Title headingLevel="h2" size="lg">
                        {strings.search.groups.other}
                      </Title>
                      <Flex direction={{ default: 'column' }} spaceItems={{ default: 'spaceItemsSm' }}>
                        {otherGroup.map((r) => (
                          <FlexItem key={r.id}>
                            <Label isCompact variant="outline">
                              {r.type}
                            </Label>{' '}
                            <Link to={buildHref(r.route)}>
                              <strong>{r.title}</strong>
                            </Link>
                            {r.official_url && (
                              <>
                                {' '}
                                (
                                <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                  {strings.search.officialDocs}
                                </a>
                                )
                              </>
                            )}
                          </FlexItem>
                        ))}
                      </Flex>
                    </StackItem>
                  )}
                </Stack>
              )}
            </SidebarContent>
          </Sidebar>
        </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
