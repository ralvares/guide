import { FlexItem, Label, Popover, type LabelProps } from '@patternfly/react-core';
import { useRef } from 'react';
import { useApp } from '../lib/context';
import { strings } from '../strings';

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

export interface NonGaMaturityNote {
  maturity: string;
  mixed: boolean;
  features: string[];
}

export function summarizeFeaturesNonGa(
  features?: Array<{ name: string; maturity?: string }>,
): NonGaMaturityNote[] {
  if (!features || features.length === 0) return [];
  const byMat = new Map<string, Set<string>>();
  let hasGa = false;
  for (const f of features) {
    const m = f.maturity ?? 'ga';
    if (m === 'ga') {
      hasGa = true;
      continue;
    }
    if (!byMat.has(m)) byMat.set(m, new Set());
    byMat.get(m)!.add(f.name);
  }
  return [...byMat.keys()].sort().map((maturity) => ({
    maturity,
    mixed: hasGa,
    features: [...byMat.get(maturity)!].sort(),
  }));
}

export function MaturityLabel({
  maturityKey,
  support,
  includesPrefix = false,
}: {
  maturityKey: string;
  support?: string;
  includesPrefix?: boolean;
}) {
  const { catalog } = useApp();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const entry = catalog?.vocab.maturity.find((m) => m.key === maturityKey);
  const baseLabel = entry?.label ?? maturityKey;
  const label = includesPrefix ? `${strings.common.includesMaturityPrefix} ${baseLabel}` : baseLabel;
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

export function AggregateMaturityLabels({
  notes,
  inlineMargin,
  asFlexItems = false,
}: {
  notes?: NonGaMaturityNote[];
  inlineMargin?: string;
  asFlexItems?: boolean;
}) {
  if (!notes || notes.length === 0) return null;
  return (
    <>
      {notes.map((n) => {
        const featText = n.features.join('; ');
        const support = n.mixed
          ? strings.common.nonGaMixedSupport(featText)
          : strings.common.nonGaOnlySupport(featText);
        const badge = (
          <MaturityLabel
            key={n.maturity}
            maturityKey={n.maturity}
            includesPrefix={n.mixed}
            support={support}
          />
        );
        if (asFlexItems) {
          return <FlexItem key={n.maturity}>{badge}</FlexItem>;
        }
        return inlineMargin ? (
          <span key={n.maturity} style={{ marginInlineStart: inlineMargin }}>
            {badge}
          </span>
        ) : (
          badge
        );
      })}
    </>
  );
}
