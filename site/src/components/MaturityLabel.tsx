import { Label, Popover, type LabelProps } from '@patternfly/react-core';
import { useRef } from 'react';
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

function toLabelColor(color?: string): LabelProps['color'] {
  if (color && VALID_COLORS.has(color as NonNullable<LabelProps['color']>)) {
    return color as LabelProps['color'];
  }
  return 'grey';
}

export function MaturityLabel({ maturityKey, support }: { maturityKey: string; support?: string }) {
  const { catalog } = useApp();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const entry = catalog?.vocab.maturity.find((m) => m.key === maturityKey);
  const label = entry?.label ?? maturityKey;
  const color = toLabelColor(entry?.color);
  const guidance = entry?.guidance;

  if (support || guidance) {
    return (
      <>
        <span ref={triggerRef}>
          <Label color={color} isCompact onClick={() => {}}>
            {label}
          </Label>
        </span>
        <Popover
          triggerRef={triggerRef}
          headerContent={label}
          bodyContent={
            <div>
              {guidance && <p>{guidance}</p>}
              {support && <p>{support}</p>}
            </div>
          }
        />
      </>
    );
  }

  return (
    <Label color={color} isCompact>
      {label}
    </Label>
  );
}
