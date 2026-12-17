import {
  Card,
  CardBody,
  CardTitle,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
} from '@patternfly/react-core';
import { strings } from '../strings';

export interface SolutionLayers {
  process?: string;
  architecture?: string;
  platform?: string;
  products?: string;
  partners?: string;
}

type LayerKey = keyof SolutionLayers;

const LAYER_ORDER: { key: LayerKey }[] = [
  { key: 'process' },
  { key: 'architecture' },
  { key: 'platform' },
  { key: 'products' },
  { key: 'partners' },
];

export function SolutionLayersCard({
  layers,
  deliveryMode,
  compact = true,
  flat = false,
}: {
  layers?: SolutionLayers;
  deliveryMode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
  compact?: boolean;
  flat?: boolean;
}) {
  if (!layers) return null;
  const rows = LAYER_ORDER.filter(({ key }) => Boolean(layers[key]));
  if (rows.length === 0) return null;

  const headingContent = (
    <>
      {strings.solutionLayers.heading}
      {deliveryMode && (
        <span
          style={{
            marginInlineStart: 'var(--pf-t--global--spacer--sm)',
            fontSize: 'var(--pf-t--global--font--size--sm)',
            fontWeight: 'normal',
            color: 'var(--pf-t--global--text--color--subtle)',
          }}
        >
          · {strings.solutionLayers.deliveryMode[deliveryMode]}
        </span>
      )}
    </>
  );

  const listContent = (
    <DescriptionList
      isCompact
      orientation={{ md: 'horizontal' }}
      horizontalTermWidthModifier={{ md: '28ch' }}
    >
      {rows.map(({ key }) => (
        <DescriptionListGroup key={key}>
          <DescriptionListTerm>{strings.solutionLayers[key]}</DescriptionListTerm>
          <DescriptionListDescription>
            <span className="spk-prose">{layers[key]}</span>
          </DescriptionListDescription>
        </DescriptionListGroup>
      ))}
    </DescriptionList>
  );

  if (flat) {
    return (
      <div className="spk-tier-block">
        <div className="spk-tier-heading">{headingContent}</div>
        {listContent}
      </div>
    );
  }

  return (
    <Card isCompact={compact} className="spk-layers-card">
      <CardTitle>{headingContent}</CardTitle>
      <CardBody>{listContent}</CardBody>
    </Card>
  );
}
