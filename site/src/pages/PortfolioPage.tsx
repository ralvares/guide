import {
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
  PageSection,
  SearchInput,
  Spinner,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AggregateMaturityLabels, summarizeFeaturesNonGa } from '../components/MaturityLabel';
import { PageErrorState } from '../components/PageErrorState';
import { useApp } from '../lib/context';
import { loadPortfolio } from '../lib/data';
import {
  computeExcludedProductSet,
  formatVersionLabel,
  shouldShowShort,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltPortfolio } from '../types/generated';

const TIER_ORDER = ['core-platform', 'included-operator', 'add-on-product', 'partner-ecosystem'] as const;

const TIER_COLOR: Record<(typeof TIER_ORDER)[number], LabelProps['color']> = {
  'core-platform': 'blue',
  'included-operator': 'green',
  'add-on-product': 'orange',
  'partner-ecosystem': 'grey',
};

export function PortfolioPage() {
  const { buildHref, filters, setStackAll } = useApp();
  const [data, setData] = useState<BuiltPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('');

  useEffect(() => {
    let active = true;
    loadPortfolio()
      .then((d) => {
        if (active) {
          setData(d);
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

  const stackAllowedProducts = useMemo(() => {
    const products = data?.products ?? [];
    const stackMeta: StackProductMeta[] = products.map((p) => ({
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier,
      docs: p.docs,
    }));
    const excluded = computeExcludedProductSet(stackMeta, filters.stackMode, filters.excludedProducts);
    if (excluded.size === 0) return products;
    return products.filter((p) => !excluded.has(p.id));
  }, [data, filters.stackMode, filters.excludedProducts]);

  const hiddenByStackCount = (data?.products.length ?? 0) - stackAllowedProducts.length;
  const effectiveSelectedTier =
    selectedTier && stackAllowedProducts.some((p) => p.tier === selectedTier) ? selectedTier : '';

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return stackAllowedProducts.filter((p) => {
      if (effectiveSelectedTier && p.tier !== effectiveSelectedTier) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.short.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.latest_release?.headline ?? '').toLowerCase().includes(q) ||
        (p.features ?? []).some((f) => f.name.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q))
      );
    });
  }, [stackAllowedProducts, filterText, effectiveSelectedTier]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !data) {
    return <PageErrorState message={error} />;
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.portfolioPage.heading}
              </Title>
              <Content>
                <p>{strings.portfolioPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Flex
                spaceItems={{ default: 'spaceItemsMd' }}
                alignItems={{ default: 'alignItemsCenter' }}
                flexWrap={{ default: 'wrap' }}
              >
                <FlexItem style={{ flex: '1 1 320px', maxWidth: '480px' }}>
                  <SearchInput
                    aria-label={strings.portfolioPage.filterPlaceholder}
                    placeholder={strings.portfolioPage.filterPlaceholder}
                    value={filterText}
                    onChange={(_e, v) => setFilterText(v)}
                    onClear={() => setFilterText('')}
                  />
                </FlexItem>
                <FlexItem>
                  <LabelGroup numLabels={10}>
                    <Label
                      color={!effectiveSelectedTier ? 'blue' : 'grey'}
                      onClick={() => setSelectedTier('')}
                    >
                      {strings.portfolioPage.allTiers} ({stackAllowedProducts.length})
                    </Label>
                    {TIER_ORDER.map((tier) => {
                      const cnt = stackAllowedProducts.filter((p) => p.tier === tier).length;
                      if (cnt === 0) return null;
                      return (
                        <Label
                          key={tier}
                          color={effectiveSelectedTier === tier ? TIER_COLOR[tier] : 'grey'}
                          onClick={() => setSelectedTier(effectiveSelectedTier === tier ? '' : tier)}
                        >
                          {strings.portfolioPage.tiers[tier]} ({cnt})
                        </Label>
                      );
                    })}
                  </LabelGroup>
                </FlexItem>
              </Flex>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>
            {hiddenByStackCount > 0 && (
              <StackItem>
                <Alert
                  component="div"
                  isInline
                  variant="info"
                  title={`${strings.trackPage.customerStack.showingPrefix} ${stackAllowedProducts.length} ${strings.trackPage.customerStack.ofLabel} ${data.products.length}`}
                >
                  <Button variant="link" isInline onClick={() => setStackAll()}>
                    {strings.common.showAllProducts}
                  </Button>
                </Alert>
              </StackItem>
            )}
            {filteredProducts.length === 0 ? (
              <StackItem>
                <Alert component="div" isInline variant="info" title={strings.common.noItems}>
                  {hiddenByStackCount > 0 && (
                    <Button variant="link" isInline onClick={() => setStackAll()}>
                      {strings.common.showAllProducts}
                    </Button>
                  )}
                </Alert>
              </StackItem>
            ) : (
              TIER_ORDER.map((tier) => {
                const items = filteredProducts.filter((p) => p.tier === tier);
                if (items.length === 0) return null;
                return (
                  <StackItem key={tier}>
                    <Stack hasGutter>
                      <StackItem>
                        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }}>
                          <FlexItem>
                            <Title headingLevel="h2" size="xl">
                              {strings.portfolioPage.tiers[tier]}
                            </Title>
                          </FlexItem>
                          <FlexItem>
                            <Label color={TIER_COLOR[tier]} isCompact>
                              {items.length}
                            </Label>
                          </FlexItem>
                        </Flex>
                      </StackItem>
                      <StackItem>
                        <Gallery hasGutter minWidths={{ default: '100%', sm: '320px' }}>
                          {items.map((p) => (
                            <GalleryItem key={p.id}>
                              <Card isFullHeight>
                                <CardTitle>
                                  <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsXs' }} flexWrap={{ default: 'wrap' }}>
                                    <FlexItem>
                                      <Link to={buildHref(`/product/${p.id}`)}>{p.name}</Link>
                                      {shouldShowShort(p.name, p.short) && (
                                        <span style={{ marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)', fontWeight: 'normal', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                          ({p.short})
                                        </span>
                                      )}
                                    </FlexItem>
                                    <AggregateMaturityLabels notes={summarizeFeaturesNonGa(p.features)} asFlexItems />
                                  </Flex>
                                </CardTitle>
                                <CardBody>
                                  <Stack hasGutter>
                                    <StackItem>
                                      <Content>
                                        <p style={{ marginBottom: 0 }}>{p.summary}</p>
                                      </Content>
                                    </StackItem>
                                    {p.latest_release && (
                                      <StackItem>
                                        <div className="spk-callout">
                                          <div style={{ fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                                            <Link to={buildHref(`/product/${p.id}`, { tab: 'whats-new' })}>
                                              <strong>{strings.portfolioPage.whatsNewBadge} {formatVersionLabel(p.latest_release.version)} →</strong>
                                            </Link>
                                          </div>
                                          <p style={{ marginTop: '4px', marginBottom: 0, fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                            {p.latest_release.headline}
                                          </p>
                                        </div>
                                      </StackItem>
                                    )}
                                    <StackItem>
                                      <div className="spk-meta-line">
                                        <span>
                                          {p.feature_count} {strings.portfolioPage.featuresSuffix}
                                        </span>
                                        <span className="spk-meta-dot">
                                          {p.capability_count} {strings.portfolioPage.capabilitiesSuffix}
                                        </span>
                                      </div>
                                    </StackItem>
                                  </Stack>
                                </CardBody>
                                <CardFooter>
                                  <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} flexWrap={{ default: 'wrap' }}>
                                    <FlexItem>
                                      <Link to={buildHref(`/product/${p.id}`)}>
                                        {strings.common.openFullAnswer} →
                                      </Link>
                                    </FlexItem>
                                    <FlexItem>
                                      <a href={p.docs} target="_blank" rel="noopener noreferrer">
                                        {strings.search.officialDocs} <ExternalLinkAltIcon />
                                      </a>
                                    </FlexItem>
                                  </Flex>
                                </CardFooter>
                              </Card>
                            </GalleryItem>
                          ))}
                        </Gallery>
                      </StackItem>
                    </Stack>
                  </StackItem>
                );
              })
            )}
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
