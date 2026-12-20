import { Alert, Button, List, ListItem, Stack, StackItem, Title } from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import {
  computeExcludedProductSet,
  formatVersionLabel,
  shouldShowShort,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import { MaturityLabel } from './MaturityLabel';

export interface BlueprintFeature {
  id: string;
  name: string;
  summary: string;
  product_id: string;
  product_short: string;
  product_name: string;
  product_summary?: string;
  product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
  maturity: string;
  since?: string;
  support?: string;
  docs_url: string;
}

export interface BlueprintCapability {
  id: string;
  name: string;
  products?: string[];
  concept?: string;
  coverage_note?: string;
  features?: BlueprintFeature[];
}

export interface BlueprintData {
  hub_summary?: string;
  platform_capabilities: Array<BlueprintCapability & { products: string[] }>;
  addon_capabilities: Array<BlueprintCapability & { products: string[] }>;
  process_capabilities: Array<BlueprintCapability>;
  customer_responsibility?: string;
}

interface GroupedProduct {
  id: string;
  name: string;
  short: string;
  summary?: string;
  tier: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
  features: BlueprintFeature[];
}

function groupFeaturesByProduct(
  caps: BlueprintCapability[],
  tierFilter: (tier: string) => boolean,
): GroupedProduct[] {
  const byProd = new Map<string, GroupedProduct>();
  for (const cap of caps) {
    for (const f of cap.features ?? []) {
      const tier = f.product_tier ?? 'add-on-product';
      if (!tierFilter(tier)) continue;
      if (!byProd.has(f.product_id)) {
        byProd.set(f.product_id, {
          id: f.product_id,
          name: f.product_name,
          short: f.product_short,
          summary: f.product_summary,
          tier,
          features: [],
        });
      }
      const grp = byProd.get(f.product_id)!;
      if (!grp.features.some((x) => x.id === f.id)) {
        grp.features.push(f);
      }
    }
  }
  const rank: Record<string, number> = {
    'core-platform': 0,
    'included-operator': 1,
    'add-on-product': 2,
    'partner-ecosystem': 3,
  };
  return [...byProd.values()].sort(
    (a, b) => (rank[a.tier] ?? 9) - (rank[b.tier] ?? 9) || a.name.localeCompare(b.name),
  );
}

export function ComplianceBlueprint({
  blueprint,
  mode = 'full',
  hideHeader = false,
}: {
  blueprint?: BlueprintData;
  mode?: 'full' | 'companions';
  hideHeader?: boolean;
}) {
  const { portfolio, filters, buildHref, setStackAll } = useApp();

  if (!blueprint) return null;

  const allCaps = [...blueprint.platform_capabilities, ...blueprint.addon_capabilities];
  const hasFeatureDetails = allCaps.some((c) => (c.features?.length ?? 0) > 0);
  const allIncludedProducts = hasFeatureDetails
    ? groupFeaturesByProduct(allCaps, (t) => t === 'core-platform' || t === 'included-operator')
    : [];
  const allAddonProducts = hasFeatureDetails
    ? groupFeaturesByProduct(allCaps, (t) => t === 'add-on-product' || t === 'partner-ecosystem')
    : [];

  const stackProductsMap = new Map<string, StackProductMeta>();
  for (const p of portfolio?.products ?? []) {
    stackProductsMap.set(p.id, {
      id: p.id,
      short: p.short,
      name: p.name,
      tier: p.tier ?? 'add-on-product',
      docs: p.docs,
    });
  }
  for (const p of [...allIncludedProducts, ...allAddonProducts]) {
    if (!stackProductsMap.has(p.id)) {
      stackProductsMap.set(p.id, {
        id: p.id,
        short: p.short,
        name: p.name,
        tier: p.tier,
      });
    }
  }
  const excludedProducts = computeExcludedProductSet(
    [...stackProductsMap.values()],
    filters.stackMode,
    filters.excludedProducts,
  );

  const includedProducts = allIncludedProducts.filter((p) => !excludedProducts.has(p.id));
  const addonProducts = allAddonProducts.filter((p) => !excludedProducts.has(p.id));
  const excludedProductGroups = [...allIncludedProducts, ...allAddonProducts].filter((p) =>
    excludedProducts.has(p.id),
  );
  const shortToId = new Map<string, string>(
    [...stackProductsMap.values()].map((p) => [p.short.toLowerCase(), p.id]),
  );
  const isBlueprintProdExcluded = (ref: string) =>
    excludedProducts.has(ref) || excludedProducts.has(shortToId.get(ref.toLowerCase()) ?? '');
  const activePlatformCaps = blueprint.platform_capabilities.filter(
    (c) => (c.products?.length ?? 0) === 0 || c.products.some((pRef) => !isBlueprintProdExcluded(pRef)),
  );
  const activeAddonCaps =
    filters.stackMode === 'included-only'
      ? []
      : blueprint.addon_capabilities.filter(
          (c) => (c.products?.length ?? 0) === 0 || c.products.some((pRef) => !isBlueprintProdExcluded(pRef)),
        );
  const excludedCaps = hasFeatureDetails
    ? []
    : [
        ...blueprint.platform_capabilities.filter((c) => !activePlatformCaps.includes(c)),
        ...blueprint.addon_capabilities.filter((c) => !activeAddonCaps.includes(c)),
      ];
  const activeGroupCount = includedProducts.length + addonProducts.length;
  const totalGroupCount = allIncludedProducts.length + allAddonProducts.length;
  const hasExcludedItems = excludedProductGroups.length > 0 || excludedCaps.length > 0;

  const hasPlatform = hasFeatureDetails ? includedProducts.length > 0 : activePlatformCaps.length > 0;
  const hasAddons = hasFeatureDetails ? addonProducts.length > 0 : activeAddonCaps.length > 0;
  const hasProcess = blueprint.process_capabilities.length > 0;
  const hasCustomer = Boolean(blueprint.customer_responsibility);

  if (!hasPlatform && !hasAddons && !hasProcess && !hasCustomer && !hasExcludedItems) return null;

  const bp = strings.complianceBlueprint;
  const cs = strings.trackPage.customerStack;

  const renderProductGroup = (products: GroupedProduct[]) => (
    <div className="spk-flat-list">
      {products.map((prod) => (
        <div key={prod.id} className="spk-product-entry">
          <div>
            <Link to={buildHref(`/product/${prod.id}`)}>
              <strong>{prod.name}</strong>
            </Link>
            {shouldShowShort(prod.name, prod.short) && (
              <span style={{ color: 'var(--pf-t--global--text--color--subtle)', marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                ({prod.short})
              </span>
            )}
          </div>
          {prod.summary && <p className="spk-product-what">{prod.summary}</p>}
          <ul className="spk-feature-list">
            {prod.features.map((f) => (
              <li key={f.id}>
                <strong>{f.name}</strong>
                {f.since && (
                  <span style={{ color: 'var(--pf-t--global--text--color--subtle)', marginInlineStart: '6px', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                    (Since {formatVersionLabel(f.since)})
                  </span>
                )}
                <strong>:</strong> {f.summary}{' '}
                {f.maturity && f.maturity !== 'ga' && (
                  <>
                    <MaturityLabel maturityKey={f.maturity} support={f.support} />{' '}
                  </>
                )}
                <a href={f.docs_url} target="_blank" rel="noopener noreferrer" aria-label={f.name}>
                  <ExternalLinkAltIcon />
                </a>
                {f.support && (
                  <div
                    style={{
                      marginTop: '3px',
                      fontSize: 'var(--pf-t--global--font--size--sm)',
                      color: 'var(--pf-t--global--text--color--subtle)',
                    }}
                  >
                    <strong>Verified scope &amp; limits:</strong> {f.support}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  const renderCapabilityList = (caps: BlueprintCapability[]) => (
    <div className="spk-flat-list">
      {caps.map((c) => (
        <div key={c.id} className="spk-product-entry">
          <div>
            <Link to={buildHref(`/capability/${c.id}`)}>
              <strong>{c.name}</strong>
            </Link>
          </div>
          {c.concept && <p className="spk-product-what">{c.concept}</p>}
        </div>
      ))}
    </div>
  );

  return (
    <Stack hasGutter>
      {!hideHeader && (
        <StackItem>
          <Title headingLevel="h3" size="md">
            {mode === 'companions' ? bp.companionsHeading : bp.heading}
          </Title>
          <p className="spk-prose" style={{ marginTop: '4px', marginBottom: 0, color: 'var(--pf-t--global--text--color--subtle)', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
            {mode === 'companions' ? bp.companionsIntro : bp.intro}
          </p>
        </StackItem>
      )}

      {hasPlatform && (
        <StackItem>
          <div className="spk-tier-block">
            <div className="spk-tier-heading">
              <span className="spk-tier-dot spk-tier-dot-included" aria-hidden="true" />
              <span>{bp.platformLayer}</span>
            </div>
            {hasFeatureDetails ? renderProductGroup(includedProducts) : renderCapabilityList(activePlatformCaps)}
          </div>
        </StackItem>
      )}

      {hasAddons && (
        <StackItem>
          <div className="spk-tier-block">
            <div className="spk-tier-heading">
              <span className="spk-tier-dot spk-tier-dot-addon" aria-hidden="true" />
              <span>{bp.addonLayer}</span>
            </div>
            {hasFeatureDetails ? renderProductGroup(addonProducts) : renderCapabilityList(activeAddonCaps)}
          </div>
        </StackItem>
      )}

      {hasExcludedItems && (
        <StackItem>
          <Alert
            component="div"
            isInline
            variant="warning"
            title={
              !hasPlatform && !hasAddons
                ? cs.allExcludedTitle
                : hasFeatureDetails
                  ? `${cs.partialStackTitle} (${activeGroupCount} ${cs.ofLabel} ${totalGroupCount})`
                  : cs.partialStackTitle
            }
          >
            <p>{!hasPlatform && !hasAddons ? cs.allExcludedBody : cs.partialStackBody}</p>
            {excludedProductGroups.length > 0 ? (
              <List isPlain>
                {excludedProductGroups.map((g) => (
                  <ListItem key={g.id}>
                    <Link to={buildHref(`/product/${g.id}`)}>
                      <strong>
                        {g.name}
                        {shouldShowShort(g.name, g.short) ? ` (${g.short})` : ''}
                      </strong>
                    </Link>
                    : {g.features.map((f) => f.name).join('; ')}
                  </ListItem>
                ))}
              </List>
            ) : (
              <List isPlain>
                {excludedCaps.map((c) => (
                  <ListItem key={c.id}>
                    <Link to={buildHref(`/capability/${c.id}`)}>
                      <strong>{c.name}</strong>
                    </Link>
                  </ListItem>
                ))}
              </List>
            )}
            <div style={{ marginTop: '6px' }}>
              <Button variant="link" isInline onClick={() => setStackAll()}>
                {strings.common.showAllProducts}
              </Button>
            </div>
          </Alert>
        </StackItem>
      )}

      {hasProcess && (
        <StackItem>
          <div className="spk-tier-block">
            <div className="spk-tier-heading">
              <span className="spk-tier-dot spk-tier-dot-customer" aria-hidden="true" />
              <span>{bp.processLayer}</span>
            </div>
            {renderCapabilityList(blueprint.process_capabilities)}
          </div>
        </StackItem>
      )}

      {hasCustomer && (
        <StackItem>
          <div className="spk-callout">
            <div className="spk-tier-heading" style={{ marginBottom: '4px' }}>
              <span className="spk-tier-dot spk-tier-dot-customer" aria-hidden="true" />
              <span>{bp.customerLayer}</span>
            </div>
            <p className="spk-prose" style={{ margin: 0, fontSize: 'var(--pf-t--global--font--size--sm)' }}>
              {blueprint.customer_responsibility}
            </p>
          </div>
        </StackItem>
      )}
    </Stack>
  );
}
