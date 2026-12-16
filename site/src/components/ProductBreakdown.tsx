import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';
import { MaturityLabel } from './MaturityLabel';

export interface ModularFeature {
  id: string;
  product: string;
  product_short: string;
  product_name: string;
  product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
  name: string;
  summary: string;
  maturity: string;
  docs_url: string;
}

const TIER_ORDER: Record<string, number> = {
  'core-platform': 0,
  'included-operator': 1,
  'add-on-product': 2,
  'partner-ecosystem': 3,
};

const TIER_COLOR: Record<string, LabelProps['color']> = {
  'core-platform': 'blue',
  'included-operator': 'green',
  'add-on-product': 'orange',
  'partner-ecosystem': 'grey',
};

export function ProductBreakdown({
  features,
  excludedProducts,
}: {
  features: ModularFeature[];
  excludedProducts?: Set<string>;
}) {
  const { buildHref } = useApp();
  if (!features || features.length === 0) return null;

  // Group features by product
  const byProduct = new Map<
    string,
    {
      id: string;
      short: string;
      name: string;
      tier: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
      features: ModularFeature[];
    }
  >();

  for (const f of features) {
    if (!byProduct.has(f.product)) {
      byProduct.set(f.product, {
        id: f.product,
        short: f.product_short,
        name: f.product_name,
        tier: f.product_tier ?? 'add-on-product',
        features: [],
      });
    }
    const grp = byProduct.get(f.product)!;
    if (!grp.features.some((x) => x.id === f.id)) {
      grp.features.push(f);
    }
  }

  const allGroups = [...byProduct.values()].sort(
    (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9) || a.name.localeCompare(b.name),
  );
  const activeGroups = allGroups.filter((g) => !excludedProducts?.has(g.id));
  const excludedGroups = allGroups.filter((g) => excludedProducts?.has(g.id));
  const cs = strings.trackPage.customerStack;

  return (
    <Stack hasGutter>
      <StackItem>
        <Flex alignItems={{ default: 'alignItemsCenter' }} justifyContent={{ default: 'justifyContentSpaceBetween' }} flexWrap={{ default: 'wrap' }} spaceItems={{ default: 'spaceItemsSm' }}>
          <FlexItem>
            <Title headingLevel="h4" size="md">
              {cs.howEachProductHelps}
            </Title>
          </FlexItem>
          {excludedGroups.length > 0 && activeGroups.length > 0 && (
            <FlexItem>
              <Label isCompact color="orange">
                {cs.partialStackTitle} ({activeGroups.length} / {allGroups.length})
              </Label>
            </FlexItem>
          )}
        </Flex>
      </StackItem>

      {activeGroups.length === 0 ? (
        <StackItem>
          <Alert isInline variant="warning" title={cs.allExcludedTitle}>
            <p>{cs.allExcludedBody}</p>
            <LabelGroup numLabels={10}>
              {excludedGroups.map((g) => (
                <Label key={g.id} isCompact variant="outline">
                  {g.name} ({g.short})
                </Label>
              ))}
            </LabelGroup>
          </Alert>
        </StackItem>
      ) : (
        <StackItem>
          <Gallery hasGutter minWidths={{ default: '280px' }}>
            {activeGroups.map((grp) => (
              <GalleryItem key={grp.id}>
                <Card isCompact isFullHeight>
                  <CardTitle>
                    <Flex
                      justifyContent={{ default: 'justifyContentSpaceBetween' }}
                      alignItems={{ default: 'alignItemsFlexStart' }}
                      flexWrap={{ default: 'wrap' }}
                      spaceItems={{ default: 'spaceItemsXs' }}
                    >
                      <FlexItem>
                        <Link to={buildHref(`/product/${grp.id}`)}>{grp.name}</Link>
                      </FlexItem>
                      <FlexItem>
                        <Label isCompact color={TIER_COLOR[grp.tier] ?? 'grey'}>
                          {strings.portfolioPage.tiers[grp.tier]}
                        </Label>
                      </FlexItem>
                    </Flex>
                  </CardTitle>
                  <CardBody>
                    <List isPlain>
                      {grp.features.map((f) => (
                        <ListItem key={f.id} style={{ marginBottom: 'var(--pf-t--global--spacer--xs)' }}>
                          <div>
                            <strong>{f.name}</strong> <MaturityLabel maturityKey={f.maturity} />
                          </div>
                          <div>
                            <small>{f.summary}</small>{' '}
                            <a href={f.docs_url} target="_blank" rel="noopener noreferrer" aria-label={f.name}>
                              <ExternalLinkAltIcon />
                            </a>
                          </div>
                        </ListItem>
                      ))}
                    </List>
                  </CardBody>
                </Card>
              </GalleryItem>
            ))}
          </Gallery>
        </StackItem>
      )}

      {excludedGroups.length > 0 && activeGroups.length > 0 && (
        <StackItem>
          <Alert
            isInline
            variant="warning"
            title={`${cs.partialStackTitle} (${activeGroups.length} of ${allGroups.length} products active)`}
          >
            <p>{cs.partialStackBody}</p>
            <List isPlain>
              {excludedGroups.map((g) => (
                <ListItem key={g.id}>
                  <strong>{g.name} ({g.short}):</strong> {g.features.map((f) => f.name).join('; ')}
                </ListItem>
              ))}
            </List>
          </Alert>
        </StackItem>
      )}
    </Stack>
  );
}
