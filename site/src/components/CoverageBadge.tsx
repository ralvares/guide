import { Alert, Content, Label, Popover } from '@patternfly/react-core';
import { InfoCircleIcon } from '@patternfly/react-icons';
import { strings } from '../strings';

export function CoverageBadge({
  coverage,
  coverageNote,
}: {
  coverage: 'full' | 'partial';
  coverageNote?: string;
}) {
  const isFull = coverage === 'full';
  const exp = strings.enums.coverageExplainer;
  const header = isFull ? exp.fullTitle : exp.partialTitle;
  const note = coverageNote || (!isFull ? exp.defaultPartialFallback : undefined);

  return (
    <Popover
      headerContent={header}
      bodyContent={
        <Content>
          <p>{isFull ? exp.fullBody : exp.partialBody}</p>
          {note && (
            <p>
              <strong>{exp.whatsCoveredLabel}:</strong> {note}
            </p>
          )}
        </Content>
      }
    >
      <Label
        isCompact
        color={isFull ? 'green' : 'orange'}
        icon={<InfoCircleIcon />}
        onClick={(e) => e.stopPropagation()}
        style={{ cursor: 'pointer' }}
      >
        {strings.enums.coverage[coverage]}
      </Label>
    </Popover>
  );
}

export function CoverageLegend({ showResolution = true }: { showResolution?: boolean }) {
  const exp = strings.enums.coverageExplainer;
  return (
    <Alert isInline variant="info" title={exp.heading}>
      <Content>
        <p>
          <strong>{strings.enums.coverage.full}:</strong> {exp.fullBody}
        </p>
        <p>
          <strong>{strings.enums.coverage.partial}:</strong> {exp.partialBody}
        </p>
        {showResolution && (
          <p>
            <strong>{exp.resolutionHeading}:</strong> {exp.resolutionNote}
          </p>
        )}
      </Content>
    </Alert>
  );
}
