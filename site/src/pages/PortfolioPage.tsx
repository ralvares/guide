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
  Tab,
  Tabs,
  TabTitleText,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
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

const CHANGE_COLOR: Record<string, LabelProps['color']> = {
  'tech-preview': 'orange',
  deprecated: 'red',
  'fix-or-known-issue': 'grey',
  highlight: 'blue',
};

export function PortfolioPage() {
  const { catalog, buildHref } = useApp();
  const [data, setData] = useState<BuiltPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [filterText, setFilterText] = useState('');
  const [selectedStage, setSelectedStage] = useState<string>('');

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

  const stageLabelMap = useMemo(
    () => new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label])),
    [catalog],
  );

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return (data?.products ?? []).filter((p) => {
      if (selectedStage && !p.stages.includes(selectedStage)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.short.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.features ?? []).some((f) => f.name.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q))
      );
    });
  }, [data, filterText, selectedStage]);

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
                {strings.portfolioPage.heading}
              </Title>
              <Content>
                <p>{strings.portfolioPage.subtitle}</p>
              </Content>
            </StackItem>
            <StackItem>
              <Tabs
                activeKey={activeTab}
                onSelect={(_e, k) => setActiveTab(Number(k))}
                aria-label={strings.portfolioPage.heading}
              >
                <Tab
                  eventKey={0}
                  tabContentId="portfolio-tab-0"
                  title={
                    <TabTitleText>
                      {strings.portfolioPage.byTierTab} ({data.products.length})
                    </TabTitleText>
                  }
                />
                <Tab
                  eventKey={1}
                  tabContentId="portfolio-tab-1"
                  title={<TabTitleText>{strings.portfolioPage.byStageTab}</TabTitleText>}
                />
                <Tab
                  eventKey={2}
                  tabContentId="portfolio-tab-2"
                  title={
                    <TabTitleText>
                      {strings.portfolioPage.whatsNewTab} ({data.whats_new.length})
                    </TabTitleText>
                  }
                />
              </Tabs>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <div id="portfolio-tab-0" role="tabpanel" hidden={activeTab !== 0}>
            {activeTab === 0 && (
              <Stack hasGutter>
                <StackItem>
                  <div className="spk-hero-search">
                    <SearchInput
                      aria-label={strings.portfolioPage.filterPlaceholder}
                      placeholder={strings.portfolioPage.filterPlaceholder}
                      value={filterText}
                      onChange={(_e, v) => setFilterText(v)}
                      onClear={() => setFilterText('')}
                    />
                  </div>
                </StackItem>

                {TIER_ORDER.map((tier) => {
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
                          <Gallery hasGutter minWidths={{ default: '310px' }}>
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
                                      <StackItem>
                                        <LabelGroup>
                                          <Label variant="outline" isCompact>
                                            {p.feature_count} {strings.portfolioPage.featuresSuffix}
                                          </Label>
                                          <Label variant="outline" isCompact>
                                            {p.capability_count} {strings.portfolioPage.capabilitiesSuffix}
                                          </Label>
                                          {p.stages.map((st) => (
                                            <Label key={st} color="blue" isCompact>
                                              {stageLabelMap.get(st) ?? st}
                                            </Label>
                                          ))}
                                        </LabelGroup>
                                      </StackItem>
                                    </Stack>
                                  </CardBody>
                                  <CardFooter>
                                    <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }}>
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
                })}
              </Stack>
            )}
          </div>

          <div id="portfolio-tab-1" role="tabpanel" hidden={activeTab !== 1}>
            {activeTab === 1 && catalog && (
              <Stack hasGutter>
                <StackItem>
                  <LabelGroup>
                    <Label
                      color={!selectedStage ? 'blue' : 'grey'}
                      onClick={() => setSelectedStage('')}
                    >
                      {strings.common.all}
                    </Label>
                    {catalog.vocab.stages.map((st) => (
                      <Label
                        key={st.key}
                        color={selectedStage === st.key ? 'blue' : 'grey'}
                        onClick={() => setSelectedStage(selectedStage === st.key ? '' : st.key)}
                      >
                        {st.label}
                      </Label>
                    ))}
                  </LabelGroup>
                </StackItem>
                <StackItem>
                  <Gallery hasGutter minWidths={{ default: '310px' }}>
                    {filteredProducts.map((p) => (
                      <GalleryItem key={p.id}>
                        <Card isCompact isFullHeight>
                          <CardTitle>
                            <Link to={buildHref(`/product/${p.id}`)}>{p.name}</Link>{' '}
                            <Label color={TIER_COLOR[p.tier]} isCompact>
                              {strings.portfolioPage.tiers[p.tier]}
                            </Label>
                          </CardTitle>
                          <CardBody>
                            <p>{p.summary}</p>
                          </CardBody>
                        </Card>
                      </GalleryItem>
                    ))}
                  </Gallery>
                </StackItem>
              </Stack>
            )}
          </div>

          <div id="portfolio-tab-2" role="tabpanel" hidden={activeTab !== 2}>
            {activeTab === 2 && (
              <Stack hasGutter>
                {data.whats_new.map((bundle) => (
                  <StackItem key={`${bundle.product}-${bundle.version}`}>
                    <Card>
                      <CardTitle>
                        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                          <FlexItem>
                            <strong>{bundle.product.toUpperCase()}</strong> · v{bundle.version}
                          </FlexItem>
                          <FlexItem>
                            <Label color="blue" isCompact>
                              {bundle.entries.length}
                            </Label>
                          </FlexItem>
                        </Flex>
                      </CardTitle>
                      <CardBody>
                        <Stack hasGutter>
                          {bundle.entries.map((e, idx) => {
                            const labelMap = strings.portfolioPage.changeTypes as Record<string, string>;
                            return (
                              <StackItem key={`${e.url}-${idx}`}>
                                <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
                                  <FlexItem>
                                    <Label isCompact color={CHANGE_COLOR[e.change_type] ?? 'blue'}>
                                      {labelMap[e.change_type] ?? e.change_type}
                                    </Label>
                                  </FlexItem>
                                  <FlexItem>
                                    <a href={e.url} target="_blank" rel="noopener noreferrer">
                                      <strong>{e.title}</strong> <ExternalLinkAltIcon />
                                    </a>
                                  </FlexItem>
                                </Flex>
                                <div>{e.summary}</div>
                              </StackItem>
                            );
                          })}
                        </Stack>
                      </CardBody>
                    </Card>
                  </StackItem>
                ))}
              </Stack>
            )}
          </div>
        </div>
      </PageSection>
    </>
  );
}
