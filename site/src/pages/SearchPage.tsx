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
import { loadSearchIndexJson } from '../lib/data';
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
  'product',
  'control',
  'regulation',
  'question',
  'capability',
  'feature',
  'demo',
  'lab',
  'news',
  'cve',
  'track',
  'topic',
  'term',
  'resource',
] as const;

function isExactProductMatch(id: string, title: string, qNorm: string): boolean {
  if (!qNorm || !id.startsWith('product:')) return false;
  const prodId = id.slice('product:'.length).toLowerCase();
  if (qNorm === prodId) return true;
  const shortMatch = /\(([^)]+)\)\s*$/.exec(title);
  if (!shortMatch) return false;
  const prodShort = shortMatch[1].trim().toLowerCase();
  if (qNorm === prodShort) return true;
  if (/^rh[a-z]{2,}$/.test(prodShort) && qNorm === prodShort.slice(2)) return true;
  return false;
}

let cachedIndexPromise: Promise<MiniSearch<SearchDoc>> | null = null;

function getSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = loadSearchIndexJson()
      .then((raw) =>
        MiniSearch.loadJSON<SearchDoc>(JSON.stringify(raw), {
          fields: ['title', 'aliases', 'tags', 'text'],
          storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text'],
          tokenize: (text) =>
            text
              .toLowerCase()
              .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)/)
              .filter(Boolean),
        }),
      )
      .catch((err) => {
        cachedIndexPromise = null;
        throw err;
      });
  }
  return cachedIndexPromise;
}

export function SearchPage() {
  const { catalog, filters, setSegment, buildHref } = useApp();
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
    const qNorm = queryParam.trim().toLowerCase();
    const boostDocument = (id: unknown, _term: string, stored?: Record<string, unknown>) => {
      const strId = String(id);
      if (stored?.type === 'product' && strId.startsWith('product:')) {
        if (isExactProductMatch(strId, String(stored.title ?? ''), qNorm)) return 2.5;
        return 1.25;
      }
      if (stored?.type === 'regulation' || stored?.type === 'track') return 1.15;
      if (effSeg && stored?.type === 'question') {
        const segs = String(stored.segments ?? '').split(',').filter(Boolean);
        if (segs.includes(effSeg)) return 1.5;
      }
      return 1;
    };
    const hits = index.search(queryParam.trim(), {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: (term) => term.length >= 3,
      fuzzy: (term) => (term.length <= 4 ? false : 0.2),
      combineWith: 'AND',
      boostDocument,
    }) as unknown as SearchDoc[];
    // Fallback to OR only when AND returns zero hits for multi-word queries
    const finalHits =
      hits.length > 0
        ? hits
        : (index.search(queryParam.trim(), {
            boost: { title: 4, aliases: 5, tags: 2, text: 1 },
            prefix: (term) => term.length >= 3,
            fuzzy: (term) => (term.length <= 4 ? false : 0.2),
            boostDocument,
          }) as unknown as SearchDoc[]);
    return finalHits.filter((h) => selectedTypes.has(h.type));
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

  const productsGroup = results.filter((r) => r.type === 'product');
  const controlsGroup = results.filter((r) => r.type === 'control' || r.type === 'regulation');
  const questionsGroup = results.filter((r) => r.type === 'question');
  const capsGroup = results.filter((r) => r.type === 'capability' || r.type === 'feature');
  const demosGroup = results.filter((r) => r.type === 'demo' || r.type === 'lab');
  const newsGroup = results.filter((r) => r.type === 'news' || r.type === 'cve');
  const otherGroup = results.filter((r) => ['track', 'topic', 'term', 'resource'].includes(r.type));
  const topScore = results[0]?.score ?? 0;
  const qNorm = queryParam.trim().toLowerCase();
  const hasExactProductMatch = productsGroup.some((p) => isExactProductMatch(p.id, p.title, qNorm));
  const bestControl =
    !hasExactProductMatch && controlsGroup[0] && controlsGroup[0].score >= topScore * 0.65
      ? controlsGroup[0]
      : undefined;

  const snippet = (txt: string, max = 220) => (txt.length > max ? `${txt.slice(0, max).trim()}…` : txt);

  const orderedSectionKeys = [
    { key: 'products', score: productsGroup[0]?.score ?? -1 },
    { key: 'controls', score: controlsGroup[0]?.score ?? -1 },
    { key: 'news', score: newsGroup[0]?.score ?? -1 },
    { key: 'questions', score: questionsGroup[0]?.score ?? -1 },
    { key: 'caps', score: capsGroup[0]?.score ?? -1 },
    { key: 'demos', score: demosGroup[0]?.score ?? -1 },
    { key: 'other', score: otherGroup[0]?.score ?? -1 },
  ]
    .filter((s) => s.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.key);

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
            <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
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
                      label={strings.search.typeLabels[t]}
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
              {error ? null : !index ? (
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
                      <Button variant="primary" component={(props) => <Link {...props} to={buildHref('/contribute')} />}>
                        {strings.trackPage.contributeLink}
                      </Button>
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
                        <CardBody>{snippet(bestControl.text)}</CardBody>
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

                  {orderedSectionKeys.map((secKey) => {
                    if (secKey === 'products') {
                      return (
                        <StackItem key="products">
                          <Title headingLevel="h2" size="lg">
                            {strings.nav.portfolio}
                          </Title>
                          <Gallery hasGutter minWidths={{ default: '100%', sm: '260px' }}>
                            {productsGroup.map((r) => (
                              <GalleryItem key={r.id}>
                                <Card isCompact isFullHeight className="spk-hero-card">
                                  <CardTitle>
                                    <Link to={buildHref(r.route)}>{r.title}</Link>
                                  </CardTitle>
                                  <CardBody>{snippet(r.text)}</CardBody>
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
                      );
                    }
                    if (secKey === 'controls') {
                      return (
                        <StackItem key="controls">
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
                                        <div>{snippet(r.text)}</div>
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
                      );
                    }
                    if (secKey === 'news') {
                      return (
                        <StackItem key="news">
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
                                        <Link to={buildHref(r.route)}>
                                          <strong>{r.title}</strong>
                                        </Link>{' '}
                                        <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                          · {strings.search.typeLabels[r.type as keyof typeof strings.search.typeLabels] ?? r.type}
                                        </span>
                                        <div className="spk-prose">{snippet(r.text)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    if (secKey === 'questions') {
                      return (
                        <StackItem key="questions">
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
                                        <div>{snippet(r.text)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    if (secKey === 'caps') {
                      return (
                        <StackItem key="caps">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.capabilities}
                          </Title>
                          <Gallery hasGutter minWidths={{ default: '100%', sm: '240px' }}>
                            {capsGroup.map((r) => (
                              <GalleryItem key={r.id}>
                                <Card isCompact isFullHeight>
                                  <CardTitle>
                                    <Link to={buildHref(r.route)}>{r.title}</Link>
                                  </CardTitle>
                                  <CardBody>{snippet(r.text)}</CardBody>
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
                      );
                    }
                    if (secKey === 'demos') {
                      return (
                        <StackItem key="demos">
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
                                        <div>{snippet(r.text)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    return (
                      <StackItem key="other">
                        <Title headingLevel="h2" size="lg">
                          {strings.search.groups.other}
                        </Title>
                        <Flex direction={{ default: 'column' }} spaceItems={{ default: 'spaceItemsSm' }}>
                          {otherGroup.map((r) => (
                            <FlexItem key={r.id}>
                              <Link to={buildHref(r.route)}>
                                <strong>{r.title}</strong>
                              </Link>{' '}
                              <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                · {strings.search.typeLabels[r.type as keyof typeof strings.search.typeLabels] ?? r.type}
                              </span>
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
                    );
                  })}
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
