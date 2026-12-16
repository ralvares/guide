import {
  Alert,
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
import { Link, useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { loadPortfolio } from '../lib/data';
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
  const { buildHref } = useApp();
  const navigate = useNavigate();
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

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return (data?.products ?? []).filter((p) => {
      if (selectedTier && p.tier !== selectedTier) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.short.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.latest_release?.headline ?? '').toLowerCase().includes(q) ||
        (p.features ?? []).some((f) => f.name.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q))
      );
    });
  }, [data, filterText, selectedTier]);

  if (loading) {
    return (
      <PageSection>
        <Spinner aria-label={strings.loading} />
      </PageSection>
    );
  }
  if (error || !data) {
    return (
      <PageSection>
        <Alert isInline variant="danger" title={strings.errorTitle}>
          {error ?? strings.notFound}
        </Alert>
      </PageSection>
    );
  }

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.portfolioPage.heading} ({filteredProducts.length})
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
                      color={!selectedTier ? 'blue' : 'grey'}
                      onClick={() => setSelectedTier('')}
                    >
                      {strings.portfolioPage.allTiers} ({data.products.length})
                    </Label>
                    {TIER_ORDER.map((tier) => {
                      const cnt = data.products.filter((p) => p.tier === tier).length;
                      if (cnt === 0) return null;
                      return (
                        <Label
                          key={tier}
                          color={selectedTier === tier ? TIER_COLOR[tier] : 'grey'}
                          onClick={() => setSelectedTier(selectedTier === tier ? '' : tier)}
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
            {filteredProducts.length === 0 ? (
              <StackItem>
                <Alert isInline variant="info" title={strings.common.noItems} />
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
                        <Gallery hasGutter minWidths={{ default: '320px' }}>
                          {items.map((p) => (
                            <GalleryItem key={p.id}>
                              <Card isFullHeight>
                                <CardTitle>
                                  <Flex
                                    justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                    alignItems={{ default: 'alignItemsFlexStart' }}
                                    spaceItems={{ default: 'spaceItemsSm' }}
                                  >
                                    <FlexItem>
                                      <Link to={buildHref(`/product/${p.id}`)}>{p.name}</Link>
                                    </FlexItem>
                                    <FlexItem>
                                      <Label color={TIER_COLOR[p.tier]} isCompact>
                                        {p.short}
                                      </Label>
                                    </FlexItem>
                                  </Flex>
                                </CardTitle>
                                <CardBody>
                                  <Stack hasGutter>
                                    <StackItem>
                                      <Content>
                                        <p>{p.summary}</p>
                                      </Content>
                                    </StackItem>
                                    {p.latest_release && (
                                      <StackItem>
                                        <div className="spk-callout">
                                          <Flex
                                            justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                            alignItems={{ default: 'alignItemsCenter' }}
                                            flexWrap={{ default: 'wrap' }}
                                            spaceItems={{ default: 'spaceItemsXs' }}
                                          >
                                            <FlexItem>
                                              <Label
                                                color="blue"
                                                isCompact
                                                onClick={() => navigate(buildHref(`/product/${p.id}`, { tab: 'whats-new' }))}
                                              >
                                                {strings.portfolioPage.whatsNewBadge} v{p.latest_release.version} →
                                              </Label>
                                            </FlexItem>
                                          </Flex>
                                          <p style={{ marginTop: 'var(--pf-t--global--spacer--xs)', marginBottom: 0 }}>
                                            <small>{p.latest_release.headline}</small>
                                          </p>
                                        </div>
                                      </StackItem>
                                    )}
                                    <StackItem>
                                      <LabelGroup numLabels={6}>
                                        <Label variant="outline" isCompact>
                                          {p.feature_count} {strings.portfolioPage.featuresSuffix}
                                        </Label>
                                        <Label variant="outline" isCompact>
                                          {p.capability_count} {strings.portfolioPage.capabilitiesSuffix}
                                        </Label>
                                      </LabelGroup>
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
