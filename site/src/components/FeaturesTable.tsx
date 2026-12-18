import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';
import type { BuiltTrackPage } from '../types/generated';
import { MaturityLabel } from './MaturityLabel';

type FeatureItem = BuiltTrackPage['questions'][number]['features'][number];

export function FeaturesTable({ features }: { features: FeatureItem[] }) {
  const { catalog, buildHref } = useApp();
  const stageLabels = new Map((catalog?.vocab.stages ?? []).map((s) => [s.key, s.label]));

  if (features.length === 0) return null;

  return (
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
        {features.map((f) => {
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
                    {strings.provenance.sincePrefix} {f.since}
                  </div>
                )}
              </Td>
            </Tr>
          );
        })}
      </Tbody>
    </Table>
  );
}
