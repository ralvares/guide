import {
  Card,
  CardBody,
  CardTitle,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
  LabelGroup,
  type LabelProps,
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

const LAYER_ORDER: { key: LayerKey; color: LabelProps['color'] }[] = [
  { key: 'process', color: 'purple' },
  { key: 'architecture', color: 'blue' },
  { key: 'platform', color: 'green' },
  { key: 'products', color: 'orange' },
  { key: 'partners', color: 'grey' },
];

export function SolutionLayerBadges({ layers }: { layers?: SolutionLayers }) {
  if (!layers) return null;
  const active = LAYER_ORDER.filter(({ key }) => Boolean(layers[key]));
  if (active.length === 0) return null;
  return (
    <LabelGroup numLabels={10}>
      {active.map(({ key, color }) => (
        <Label key={key} isCompact color={color}>
          {strings.solutionLayers[key]}
        </Label>
      ))}
    </LabelGroup>
  );
}

export function SolutionLayersCard({
  layers,
  deliveryMode,
  compact = true,
}: {
  layers?: SolutionLayers;
  deliveryMode?: 'process' | 'architecture' | 'platform' | 'product' | 'hybrid';
  compact?: boolean;
}) {
  if (!layers) return null;
  const rows = LAYER_ORDER.filter(({ key }) => Boolean(layers[key]));
  if (rows.length === 0) return null;

  return (
    <Card isCompact={compact} className="spk-layers-card">
      <CardTitle>
        {strings.solutionLayers.heading}{' '}
        {deliveryMode && (
          <Label isCompact variant="outline">
            {strings.solutionLayers.deliveryMode[deliveryMode]}
          </Label>
        )}
      </CardTitle>
      <CardBody>
        <DescriptionList
          isCompact
          isHorizontal
          horizontalTermWidthModifier={{ default: '26ch' }}
        >
          {rows.map(({ key, color }) => (
            <DescriptionListGroup key={key}>
              <DescriptionListTerm>
                <Label isCompact color={color}>
                  {strings.solutionLayers[key]}
                </Label>
              </DescriptionListTerm>
              <DescriptionListDescription>{layers[key]}</DescriptionListDescription>
            </DescriptionListGroup>
          ))}
        </DescriptionList>
      </CardBody>
    </Card>
  );
}
