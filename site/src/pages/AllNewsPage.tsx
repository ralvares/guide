import {
  Alert,
  Card,
  CardBody,
  Content,
  Flex,
  FlexItem,
  FormSelect,
  FormSelectOption,
  Label,
  LabelGroup,
  PageSection,
  SearchInput,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { useEffect, useMemo, useState } from 'react';
import { BackNavBar } from '../components/BackNavBar';
import { NewsAccordionList, type NewsAccordionEntry } from '../components/NewsAccordionList';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadToday } from '../lib/data';
import { computeExcludedProductSet } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltToday } from '../types/generated';

export function AllNewsPage() {
  const { catalog, portfolio, filters } = useApp();
  const [today, setToday] = useState<BuiltToday | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedNews, setExpandedNews] = useState<string>('');
  const [newsFilter, setNewsFilter] = useState<string>('');
  const [heatFilter, setHeatFilter] = useState<string>('');
  const [productFilter, setProductFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'current' | 'archived'>('all');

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

  const allEntries = useMemo<NewsAccordionEntry[]>(() => {
    const activeEntries: NewsAccordionEntry[] = (today?.items ?? []).map((item) => ({ item, archived: false }));
    const archivedEntries: NewsAccordionEntry[] = (today?.archived_items ?? []).map((item) => ({
      item,
      archived: true,
    }));
    return [...activeEntries, ...archivedEntries].sort(
      (a, b) => b.item.date.localeCompare(a.item.date) || a.item.title.localeCompare(b.item.title),
    );
  }, [today]);

  const hasArchived = (today?.archived_items?.length ?? 0) > 0;

  const excludedProducts = useMemo(() => {
    const stackProducts = (portfolio?.products ?? []).map((p) => ({
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier,
    }));
    return computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts);
  }, [portfolio, filters.stackMode, filters.excludedProducts]);

  const newsProducts = useMemo(() => {
    const map = new Map<string, { id: string; short: string; name: string; tier?: string }>();
    for (const { item } of allEntries) {
      for (const p of item.products ?? []) {
        if (!excludedProducts.has(p.id) && !map.has(p.id)) map.set(p.id, p);
      }
    }
    const rank: Record<string, number> = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2 };
    return [...map.values()].sort(
      (a, b) => (rank[a.tier ?? ''] ?? 9) - (rank[b.tier ?? ''] ?? 9) || a.short.localeCompare(b.short),
    );
  }, [allEntries, excludedProducts]);

  const effectiveProductFilter = productFilter && !excludedProducts.has(productFilter) ? productFilter : '';

  const topicMap = useMemo(
    () => new Map((catalog?.topics ?? []).map((t) => [t.id, t.name])),
    [catalog],
  );

  const filteredEntries = useMemo(() => {
    const kw = newsFilter.trim().toLowerCase();
    return allEntries.filter(({ item, archived }) => {
      if (statusFilter === 'current' && archived) return false;
      if (statusFilter === 'archived' && !archived) return false;
      if (heatFilter && item.heat !== heatFilter) return false;
      if (effectiveProductFilter && !(item.products ?? []).some((p) => p.id === effectiveProductFilter)) return false;
      if (!kw) return true;
      return (
        item.title.toLowerCase().includes(kw) ||
        item.what_happened.toLowerCase().includes(kw) ||
        item.talk_track_30s.toLowerCase().includes(kw) ||
        (item.cves ?? []).some((c) => c.toLowerCase().includes(kw)) ||
        (item.products ?? []).some(
          (p) => !excludedProducts.has(p.id) && (p.short.toLowerCase().includes(kw) || p.name.toLowerCase().includes(kw)),
        ) ||
        (item.topics ?? []).some((t) => t.toLowerCase().includes(kw) || (topicMap.get(t) ?? '').toLowerCase().includes(kw))
      );
    });
  }, [allEntries, newsFilter, heatFilter, effectiveProductFilter, statusFilter, topicMap, excludedProducts]);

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

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <BackNavBar parentPath="/" parentLabel={strings.nav.today} currentLabel={strings.today.allNewsHeading} />
            </StackItem>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.today.allNewsHeading} ({allEntries.length})
              </Title>
              <Content>
                <p>{strings.today.allNewsSubtitle}</p>
              </Content>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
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
                            {(['', 'high', 'medium', 'low'] as const).map((h) => (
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
                        {hasArchived && (
                          <FlexItem>
                            <LabelGroup numLabels={4}>
                              {(['all', 'current', 'archived'] as const).map((st) => (
                                <Label
                                  key={st}
                                  isCompact
                                  color={statusFilter === st ? 'teal' : 'grey'}
                                  onClick={() => setStatusFilter(st)}
                                >
                                  {st === 'all'
                                    ? strings.today.statusAll
                                    : st === 'current'
                                      ? strings.today.statusCurrent
                                      : strings.today.statusArchived}
                                </Label>
                              ))}
                            </LabelGroup>
                          </FlexItem>
                        )}
                      </Flex>
                    </StackItem>
                    {newsProducts.length > 0 && (
                      <StackItem>
                        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                          <FlexItem>
                            <label htmlFor="news-product-filter" style={{ fontSize: 'var(--pf-t--global--font--size--sm)', fontWeight: 500 }}>
                              {strings.today.productsInvolved}:
                            </label>
                          </FlexItem>
                          <FlexItem style={{ minWidth: '220px', maxWidth: '100%' }}>
                            <FormSelect
                              id="news-product-filter"
                              aria-label={strings.today.productsInvolved}
                              value={effectiveProductFilter}
                              onChange={(_e, val) => setProductFilter(val)}
                            >
                              <FormSelectOption value="" label={strings.today.allProductsFilter} />
                              {newsProducts.map((p) => (
                                <FormSelectOption key={p.id} value={p.id} label={p.name} />
                              ))}
                            </FormSelect>
                          </FlexItem>
                        </Flex>
                      </StackItem>
                    )}
                  </Stack>
                </CardBody>
              </Card>
            </StackItem>

            <StackItem>
              {filteredEntries.length === 0 ? (
                <Alert component="div" isInline variant="info" title={strings.today.noMatchingNews} />
              ) : (
                <NewsAccordionList
                  entries={filteredEntries}
                  expandedNews={expandedNews}
                  onToggle={setExpandedNews}
                  topicMap={topicMap}
                  headingLevel="h2"
                />
              )}
            </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
