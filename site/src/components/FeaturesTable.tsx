import { Alert, Button, List, ListItem, Stack, StackItem } from '@patternfly/react-core';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import {
  computeExcludedProductSet,
  formatVersionLabel,
  shouldShowShort,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';
import { MaturityLabel } from './MaturityLabel';

type FeatureItem = BuiltTrackPage['questions'][number]['features'][number];

export function FeaturesTable({
  features,
  excludedProducts,
}: {
  features: FeatureItem[];
  excludedProducts?: Set<string>;
}) {
  const { catalog, portfolio, filters, buildHref, setStackAll } = useApp();
  const stageLabels = new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label]));

  if (features.length === 0) return null;

  const effectiveExcluded = (() => {
    if (excludedProducts) return excludedProducts;
    const prodMap = new Map<string, StackProductMeta>();
    for (const p of portfolio?.products ?? []) {
      prodMap.set(p.id, {
        id: p.id,
        short: p.short,
        name: p.name,
        tier: p.tier ?? 'add-on-product',
        docs: p.docs,
      });
    }
    for (const f of features) {
      if (!prodMap.has(f.product)) {
        prodMap.set(f.product, {
          id: f.product,
          short: f.product_short,
          name: f.product_name,
          tier: f.product_tier ?? 'add-on-product',
        });
      }
    }
    return computeExcludedProductSet([...prodMap.values()], filters.stackMode, filters.excludedProducts);
  })();

  const activeFeatures = features.filter((f) => !effectiveExcluded.has(f.product));
  const excludedFeatures = features.filter((f) => effectiveExcluded.has(f.product));
  const excludedByProd = new Map<string, { id: string; name: string; short: string; features: string[] }>();
  for (const f of excludedFeatures) {
    if (!excludedByProd.has(f.product)) {
      excludedByProd.set(f.product, {
        id: f.product,
        name: f.product_name,
        short: f.product_short,
        features: [],
      });
    }
    excludedByProd.get(f.product)!.features.push(f.name);
  }
  const activeProdCount = new Set(activeFeatures.map((f) => f.product)).size;
  const totalProdCount = new Set(features.map((f) => f.product)).size;
  const cs = strings.trackPage.customerStack;

  return (
    <Stack hasGutter>
      {activeFeatures.length > 0 && (
        <StackItem>
          <Table variant="compact" aria-label={strings.trackPage.featuresTable.feature}>
            <Thead>
              <Tr>
                <Th>{strings.trackPage.featuresTable.stage}</Th>
                <Th>{strings.trackPage.featuresTable.feature}</Th>
                <Th>{strings.trackPage.featuresTable.product}</Th>
                <Th>{strings.trackPage.featuresTable.maturity}</Th>
              </Tr>
            </Thead>
            <Tbody>
              {activeFeatures.map((f) => {
                const slug = f.id.split('/')[1] ?? f.id;
                return (
                  <Tr key={f.id}>
                    <Td dataLabel={strings.trackPage.featuresTable.stage}>
                      {f.stages.map((s) => stageLabels.get(s) ?? s).join(', ')}
                    </Td>
                    <Td dataLabel={strings.trackPage.featuresTable.feature}>
                      <div>
                        <Link to={buildHref(`/feature/${f.product}/${slug}`)}>
                          <strong>{f.name}</strong>
                        </Link>
                      </div>
                      {f.summary && (
                        <div style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px', maxWidth: '58ch' }}>
                          {f.summary}
                        </div>
                      )}
                      {f.support && (
                        <div style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px', maxWidth: '58ch', fontStyle: 'italic' }}>
                          <strong>{strings.provenance.scopeNoteLabel}</strong> {f.support}
                        </div>
                      )}
                    </Td>
                    <Td dataLabel={strings.trackPage.featuresTable.product}>
                      <Link to={buildHref(`/product/${f.product}`)}>{f.product_name}</Link>
                    </Td>
                    <Td dataLabel={strings.trackPage.featuresTable.maturity}>
                      <MaturityLabel maturityKey={f.maturity} support={f.support} />
                      {f.since && (
                        <div style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)', marginTop: '2px' }}>
                          {strings.provenance.sincePrefix} {formatVersionLabel(f.since)}
                        </div>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </StackItem>
      )}
      {excludedFeatures.length > 0 && (
        <StackItem>
          <Alert
            component="div"
            isInline
            variant="warning"
            title={
              activeFeatures.length === 0
                ? cs.allExcludedTitle
                : `${cs.partialStackTitle} (${activeProdCount} ${cs.ofLabel} ${totalProdCount})`
            }
          >
            <p>{activeFeatures.length === 0 ? cs.allExcludedBody : cs.partialStackBody}</p>
            <List isPlain>
              {[...excludedByProd.values()].map((g) => (
                <ListItem key={g.id}>
                  <Link to={buildHref(`/product/${g.id}`)}>
                    <strong>
                      {g.name}
                      {shouldShowShort(g.name, g.short) ? ` (${g.short})` : ''}
                    </strong>
                  </Link>
                  : {g.features.join('; ')}
                </ListItem>
              ))}
            </List>
            <div style={{ marginTop: '6px' }}>
              <Button variant="link" isInline onClick={() => setStackAll()}>
                {strings.common.showAllProducts}
              </Button>
            </div>
          </Alert>
        </StackItem>
      )}
    </Stack>
  );
}
