import { Alert, Button, List, ListItem, Stack, StackItem, Title } from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import { formatVersionLabel, shouldShowShort } from '../lib/resolution';
import { strings } from '../strings';
import { MaturityLabel } from './MaturityLabel';

export interface ModularFeature {
  id: string;
  product: string;
  product_short: string;
  product_name: string;
  product_summary?: string;
  product_tier?: 'core-platform' | 'included-operator' | 'add-on-product' | 'partner-ecosystem';
  name: string;
  summary: string;
  maturity: string;
  since?: string;
  support?: string;
  docs_url: string;
}

const TIER_ORDER: Record<string, number> = {
  'core-platform': 0,
  'included-operator': 1,
  'add-on-product': 2,
  'partner-ecosystem': 3,
};

export function ProductBreakdown({
  features,
  excludedProducts,
  heading,
  headingLevel = 'h4',
  compactOverview = false,
}: {
  features: ModularFeature[];
  excludedProducts?: Set<string>;
  heading?: string;
  headingLevel?: 'h2' | 'h3' | 'h4' | 'h5';
  compactOverview?: boolean;
}) {
  const { buildHref, setStackAll } = useApp();
  const [expandedDetails, setExpandedDetails] = useState(false);
  if (!features || features.length === 0) return null;

  const byProduct = new Map<
    string,
    {
      id: string;
      short: string;
      name: string;
      summary?: string;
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
        summary: f.product_summary,
        tier: f.product_tier ?? 'add-on-product',
        features: [],
      });
    }
    const grp = byProduct.get(f.product)!;
    if (!grp.summary && f.product_summary) grp.summary = f.product_summary;
    if (!grp.features.some((x) => x.id === f.id)) {
      grp.features.push(f);
    }
  }

  const allGroups = [...byProduct.values()].sort(
    (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9) || a.name.localeCompare(b.name),
  );
  const activeGroups = allGroups.filter((g) => !excludedProducts?.has(g.id));
  const excludedGroups = allGroups.filter((g) => excludedProducts?.has(g.id));
  const includedGroups = activeGroups.filter((g) => g.tier === 'core-platform' || g.tier === 'included-operator');
  const addonGroups = activeGroups.filter((g) => g.tier === 'add-on-product' || g.tier === 'partner-ecosystem');
  const cs = strings.trackPage.customerStack;

  const renderGroupList = (groups: typeof activeGroups) => (
    <div className="spk-flat-list">
      {groups.map((grp) => (
        <div key={grp.id} className="spk-product-entry">
          <div>
            <Link to={buildHref(`/product/${grp.id}`)}>
              <strong>{grp.name}</strong>
            </Link>
            {shouldShowShort(grp.name, grp.short) && (
              <span
                style={{
                  color: 'var(--pf-t--global--text--color--subtle)',
                  marginInlineStart: '6px',
                  fontSize: 'var(--pf-t--global--font--size--sm)',
                }}
              >
                ({grp.short})
              </span>
            )}
          </div>
          {grp.summary && <p className="spk-product-what">{grp.summary}</p>}
          {compactOverview && !expandedDetails ? (
            <p style={{ margin: '2px 0 0 0', fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
              <strong>{strings.trackPage.howItHelpsHere}:</strong>{' '}
              {grp.features.map((f, idx) => (
                <span key={f.id}>
                  {idx > 0 ? ' · ' : ''}
                  {f.name}
                  {f.maturity && f.maturity !== 'ga' && (
                    <>
                      {' '}
                      <MaturityLabel maturityKey={f.maturity} support={f.support} />
                    </>
                  )}
                </span>
              ))}
            </p>
          ) : (
            <ul className="spk-feature-list">
              {grp.features.map((f) => (
                <li key={f.id}>
                  <strong>{f.name}:</strong> {f.summary}{' '}
                  {f.maturity && f.maturity !== 'ga' && (
                    <>
                      <MaturityLabel maturityKey={f.maturity} support={f.support} />{' '}
                    </>
                  )}
                  {f.since && (
                    <span
                      style={{
                        fontSize: 'var(--pf-t--global--font--size--xs)',
                        color: 'var(--pf-t--global--text--color--subtle)',
                        marginInlineEnd: '4px',
                      }}
                    >
                      ({strings.provenance.sincePrefix} {formatVersionLabel(f.since)})
                    </span>
                  )}
                  <a href={f.docs_url} target="_blank" rel="noopener noreferrer" aria-label={f.name}>
                    <ExternalLinkAltIcon />
                  </a>
                  {f.support && (
                    <div
                      style={{
                        fontSize: 'var(--pf-t--global--font--size--xs)',
                        color: 'var(--pf-t--global--text--color--subtle)',
                        marginTop: '2px',
                      }}
                    >
                      <strong>{strings.provenance.scopeNoteLabel}</strong> {f.support}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <Stack hasGutter>
      <StackItem>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <Title headingLevel={headingLevel} size="md">
            {heading ?? cs.howEachProductHelps}
          </Title>
          {compactOverview && activeGroups.length > 0 && (
            <Button variant="link" isInline onClick={() => setExpandedDetails((v) => !v)}>
              {expandedDetails ? strings.frameworksPage.collapseAll : strings.frameworksPage.expandAll}
            </Button>
          )}
        </div>
      </StackItem>

      {activeGroups.length === 0 ? (
        <StackItem>
          <Alert component="div" isInline variant="warning" title={cs.allExcludedTitle}>
            <p>{cs.allExcludedBody}</p>
            <List isPlain>
              {excludedGroups.map((g) => (
                <ListItem key={g.id}>
                  <Link to={buildHref(`/product/${g.id}`)}>
                    <strong>
                      {g.name}
                      {shouldShowShort(g.name, g.short) ? ` (${g.short})` : ''}
                    </strong>
                  </Link>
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
      ) : (
        <>
          {includedGroups.length > 0 && (
            <StackItem>
              <div className="spk-tier-block">
                <div className="spk-tier-heading">
                  <span className="spk-tier-dot spk-tier-dot-included" aria-hidden="true" />
                  <span>{strings.trackPage.includedTierHeading}</span>
                </div>
                {renderGroupList(includedGroups)}
              </div>
            </StackItem>
          )}
          {addonGroups.length > 0 && (
            <StackItem>
              <div className="spk-tier-block">
                <div className="spk-tier-heading">
                  <span className="spk-tier-dot spk-tier-dot-addon" aria-hidden="true" />
                  <span>{strings.trackPage.addonTierHeading}</span>
                </div>
                {renderGroupList(addonGroups)}
              </div>
            </StackItem>
          )}
        </>
      )}

      {excludedGroups.length > 0 && activeGroups.length > 0 && (
        <StackItem>
          <Alert
            component="div"
            isInline
            variant="warning"
            title={`${cs.partialStackTitle} (${activeGroups.length} ${cs.ofLabel} ${allGroups.length})`}
          >
            <p>{cs.partialStackBody}</p>
            <List isPlain>
              {excludedGroups.map((g) => (
                <ListItem key={g.id}>
                  <Link to={buildHref(`/product/${g.id}`)}>
                    <strong>
                      {g.name}
                      {shouldShowShort(g.name, g.short) ? ` (${g.short})` : ''}
                    </strong>
                  </Link>
                  {': '}
                  {g.features.map((f) => f.name).join('; ')}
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
