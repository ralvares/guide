import {
  Button,
  Card,
  CardBody,
  CardTitle,
  Content,
  Flex,
  FlexItem,
  Label,
  LabelGroup,
  Stack,
  StackItem,
  Title,
  type LabelProps,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { useState } from 'react';
import { Link } from 'react-router';
import { OptionalBlocks } from '../blocks';
import { useApp } from '../lib/context';
import { computeExcludedProductSet, isDemoAllowedForStack, type StackProductMeta } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltCvePage } from '../types/generated';
import { NodeMetaBar } from './NodeMetaBar';

function vexColor(status: string): LabelProps['color'] {
  if (status === 'known_not_affected') return 'green';
  if (status === 'fixed') return 'blue';
  if (status === 'known_affected') return 'red';
  if (status === 'under_investigation') return 'orange';
  return 'grey';
}

function severityColor(sev?: string): LabelProps['color'] {
  if (sev === 'critical') return 'red';
  if (sev === 'important') return 'orange';
  if (sev === 'moderate') return 'yellow';
  return 'grey';
}

export function CveCard({
  cve,
  showMeta = false,
  headingLevel = 'h3',
}: {
  cve: BuiltCvePage;
  showMeta?: boolean;
  headingLevel?: 'h2' | 'h3';
}) {
  const { portfolio, filters, buildHref } = useApp();
  const [showOther, setShowOther] = useState(false);

  const stackProducts: StackProductMeta[] = (portfolio?.products ?? []).map((p) => ({
    id: p.id,
    short: p.short,
    name: p.name,
    tier: p.tier ?? 'add-on-product',
    docs: p.docs,
  }));
  const excludedProducts = computeExcludedProductSet(
    stackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const visibleCveDemos = cve.demos.filter((d) =>
    isDemoAllowedForStack(d, new Map(), excludedProducts, stackProducts),
  );

  const yearMatch = /^CVE-(\d{4})-/i.exec(cve.id);
  const csafVexUrl = yearMatch
    ? `https://security.access.redhat.com/data/csaf/v2/vex/${yearMatch[1]}/${cve.id.toLowerCase()}.json`
    : cve.vex.url;

  const hasMatched = cve.vex.matched_products.length > 0;
  // If VEX has entries (e.g. RHEL kernel CVEs affecting OpenShift RHCOS) but none matched a tracked OpenShift product CPE,
  // prioritize OpenShift / RHEL 9 & 10 entries first and show the top 10 automatically instead of hiding them!
  const prioritizedOther = [...cve.vex.other_products].sort((a, b) => {
    const score = (n: string) =>
      /openshift/i.test(n) ? 0 : /enterprise linux (9|10)\b/i.test(n) ? 1 : /enterprise linux 8\b/i.test(n) ? 2 : 3;
    return score(a.name) - score(b.name) || a.name.localeCompare(b.name);
  });

  const visibleProducts = showOther
    ? [...cve.vex.matched_products, ...prioritizedOther]
    : hasMatched
      ? cve.vex.matched_products
      : prioritizedOther.slice(0, 10);
  const hiddenCount = hasMatched
    ? cve.vex.other_products.length
    : Math.max(0, prioritizedOther.length - 10);

  return (
    <Card>
      <CardTitle>
        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }} spaceItems={{ default: 'spaceItemsSm' }}>
          <FlexItem>
            <Link to={buildHref(`/cve/${cve.id}`)}>
              {cve.id}
              {cve.name ? ` — ${cve.name}` : ''}
            </Link>
            <div className="spk-meta-line" style={{ marginTop: '2px', fontWeight: 'normal' }}>
              <span>{cve.component_label}</span>
              <span className="spk-meta-dot">{strings.enums.componentKind[cve.component_kind]}</span>
            </div>
          </FlexItem>
          {(cve.known_exploited || cve.severity) && (
            <FlexItem>
              <LabelGroup>
                {cve.known_exploited && (
                  <Label color="red" isCompact>
                    {strings.today.knownExploitedBadge}
                  </Label>
                )}
                {cve.severity && (
                  <Label color={severityColor(cve.severity)} isCompact>
                    {strings.enums.severity[cve.severity]}
                  </Label>
                )}
              </LabelGroup>
            </FlexItem>
          )}
        </Flex>
      </CardTitle>
      <CardBody>
        <Stack hasGutter>
          <StackItem>
            <Content>
              <p>{cve.summary}</p>
            </Content>
          </StackItem>

          <StackItem>
            <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
              <FlexItem>
                <Title headingLevel={headingLevel} size="md">
                  {strings.today.redHatSoftwareHeading}
                </Title>
              </FlexItem>
              <FlexItem>
                <span>
                  {strings.today.vexDate}: {cve.vex.updated} ·{' '}
                  <a href={csafVexUrl} target="_blank" rel="noopener noreferrer">
                    CSAF 2.0 VEX JSON <ExternalLinkAltIcon />
                  </a>
                  {' · '}
                  <a href={cve.vex.url} target="_blank" rel="noopener noreferrer">
                    {strings.today.redHatCvePage} <ExternalLinkAltIcon />
                  </a>
                </span>
              </FlexItem>
            </Flex>
            <Table variant="compact" aria-label={strings.today.redHatSoftwareHeading}>
              <Thead>
                <Tr>
                  <Th>{strings.today.cveTable.product}</Th>
                  <Th>{strings.today.cveTable.status}</Th>
                  <Th>{strings.today.cveTable.details}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {!cve.vex.found ? (
                  <Tr>
                    <Td colSpan={3}>
                      <Label color="grey">{strings.enums.vexStatus.not_found}</Label>
                    </Td>
                  </Tr>
                ) : visibleProducts.length === 0 ? (
                  <Tr>
                    <Td colSpan={3}>
                      <Label color="grey">{strings.enums.vexStatus.not_found}</Label>
                    </Td>
                  </Tr>
                ) : (
                  visibleProducts.map((p, idx) => (
                    <Tr key={`${p.cpe}-${idx}`}>
                      <Td dataLabel={strings.today.cveTable.product}>
                        {(() => {
                          const ver = p.version;
                          let label = p.name;
                          if (ver && !p.name.includes(ver)) {
                            const major = ver.split('.')[0];
                            if (major && ver.startsWith(`${major}.`) && new RegExp(`\\s+${major}$`).test(p.name)) {
                              label = `${p.name.slice(0, -major.length)}${ver}`;
                            } else {
                              label = `${p.name} ${ver}`;
                            }
                          }
                          return 'product_id' in p && p.product_id ? (
                            <Link to={buildHref(`/product/${p.product_id}`)}>{label}</Link>
                          ) : (
                            label
                          );
                        })()}
                      </Td>
                      <Td dataLabel={strings.today.cveTable.status}>
                        <Label color={vexColor(p.status)} isCompact>
                          {strings.enums.vexStatus[p.status]}
                        </Label>
                      </Td>
                      <Td dataLabel={strings.today.cveTable.details}>
                        {p.fixed_versions.length > 0 && `Fixed: ${p.fixed_versions.join(', ')} `}
                        {p.advisories.length > 0 && `(${p.advisories.join(', ')}) `}
                        {p.justification
                          ? strings.enums.vexJustification[
                              p.justification as keyof typeof strings.enums.vexJustification
                            ] ?? p.justification.replace(/_/g, ' ')
                          : ''}
                      </Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
            {hiddenCount > 0 && (
              <Button variant="link" isInline onClick={() => setShowOther((s) => !s)}>
                {showOther ? strings.common.hideOtherProducts : `${strings.common.showAllProducts} (+${hiddenCount})`}
              </Button>
            )}
          </StackItem>

          {visibleCveDemos.length > 0 && (
            <StackItem>
              <Title headingLevel={headingLevel} size="md">
                {strings.today.yourWorkloadsHeading}
              </Title>
              <Flex spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
                {visibleCveDemos.map((d) => (
                  <FlexItem key={d.id}>
                    <Button
                      variant="secondary"
                      className="spk-wrap-btn"
                      component={(props) => <Link {...props} to={buildHref(`/demo/${d.id}`)} />}
                    >
                      {d.title}
                      {d.minutes !== undefined ? ` (${d.minutes} ${strings.common.minutesShort})` : ''}
                    </Button>
                  </FlexItem>
                ))}
              </Flex>
            </StackItem>
          )}

          {showMeta && (
            <>
              <StackItem>
                <OptionalBlocks node={cve as unknown as Record<string, unknown>} />
              </StackItem>
              <StackItem>
                <NodeMetaBar
                  file={cve.file}
                  status={cve.status}
                  reviewed={cve.reviewed}
                  stale={cve.stale}
                />
              </StackItem>
            </>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}
