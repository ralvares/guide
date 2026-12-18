import {
  Card,
  CardBody,
  ExpandableSection,
  Flex,
  FlexItem,
  Label,
  Stack,
  StackItem,
} from '@patternfly/react-core';
import { useState } from 'react';
import { strings } from '../strings';

export interface ProvenanceClaim {
  subject?: string;
  claim: string;
  doc: string;
  page?: number;
  quote: string;
}

export function EvidenceProvenancePanel({
  trustTier,
  trustNote,
  evidence,
}: {
  trustTier?: 'tier1_source_verified' | 'tier2_external_reference';
  trustNote?: string;
  evidence?: ProvenanceClaim[];
}) {
  const [open, setOpen] = useState(false);
  const claims = evidence ?? [];

  if (!trustTier && claims.length === 0) return null;

  const isTier1 = trustTier === 'tier1_source_verified';
  const badgeText = isTier1
    ? `${strings.provenance.tier1Label}${claims.length > 0 ? ` (${claims.length} ${strings.provenance.claimsUnit})` : ''}`
    : strings.provenance.tier2Label;

  return (
    <div style={{ marginTop: 'var(--pf-t--global--spacer--sm)' }}>
      <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
        {trustTier && (
          <FlexItem>
            <Label isCompact color={isTier1 ? 'green' : 'orange'}>
              {badgeText}
            </Label>
          </FlexItem>
        )}
        {trustNote && (
          <FlexItem>
            <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
              {trustNote}
            </span>
          </FlexItem>
        )}
      </Flex>

      {claims.length > 0 && (
        <div style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
          <ExpandableSection
            toggleText={
              open
                ? strings.provenance.hideQuotes
                : `${strings.provenance.showQuotes} (${claims.length})`
            }
            isExpanded={open}
            onToggle={(_e, expanded) => setOpen(expanded)}
          >
            <Stack hasGutter style={{ marginTop: 'var(--pf-t--global--spacer--xs)' }}>
              {claims.map((c, idx) => (
                <StackItem key={`${c.doc}-${c.page ?? 0}-${idx}`}>
                  <Card isCompact isPlain style={{ borderLeft: '3px solid var(--pf-t--global--border--color--default)', paddingLeft: 'var(--pf-t--global--spacer--sm)' }}>
                    <CardBody style={{ padding: '4px 0' }}>
                      <div style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                        {c.subject ? <strong>{c.subject}</strong> : null}
                        {c.subject ? ' · ' : null}
                        <code>{c.doc}</code>
                        {c.page !== undefined ? ` · p. ${c.page}` : ''}
                      </div>
                      <p style={{ margin: '4px 0', fontSize: 'var(--pf-t--global--font--size--sm)' }}>
                        {c.claim}
                      </p>
                      <blockquote
                        style={{
                          margin: '4px 0 0 0',
                          padding: '6px 10px',
                          background: 'var(--pf-t--global--background--color--secondary--default)',
                          borderRadius: '4px',
                          fontSize: 'var(--pf-t--global--font--size--xs)',
                          fontStyle: 'italic',
                        }}
                      >
                        “{c.quote}”
                      </blockquote>
                    </CardBody>
                  </Card>
                </StackItem>
              ))}
            </Stack>
          </ExpandableSection>
        </div>
      )}
    </div>
  );
}
