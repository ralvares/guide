import { Label, Popover, type LabelProps } from '@patternfly/react-core';
import { useApp } from '../lib/context';

const VALID_COLORS = new Set<NonNullable<LabelProps['color']>>([
  'blue',
  'teal',
  'green',
  'orange',
  'purple',
  'red',
  'orangered',
  'grey',
  'yellow',
]);

export function toLabelColor(color?: string): LabelProps['color'] {
  if (color && VALID_COLORS.has(color as NonNullable<LabelProps['color']>)) {
    return color as LabelProps['color'];
  }
  return 'grey';
}

export function MaturityLabel({ maturityKey, support }: { maturityKey: string; support?: string }) {
  const { catalog } = useApp();
  const entry = catalog?.vocab.maturity.find((m) => m.key === maturityKey);
  const label = entry?.label ?? maturityKey;
  const color = toLabelColor(entry?.color);
  const guidance = entry?.guidance;

  const badge = (
    <Label color={color} isCompact>
      {label}
    </Label>
  );

  if (support || guidance) {
    return (
      <Popover
        headerContent={label}
        bodyContent={
          <div>
            {guidance && <p>{guidance}</p>}
            {support && <p>{support}</p>}
          </div>
        }
      >
        <span style={{ cursor: 'pointer' }}>{badge}</span>
      </Popover>
    );
  }

  return badge;
}
