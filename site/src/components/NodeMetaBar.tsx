import { Button, ExpandableSection, Flex, FlexItem, Label } from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import { useState } from 'react';
import { useApp } from '../lib/context';
import { buildGitHubEditUrl } from '../lib/data';
import { strings } from '../strings';

export function NodeMetaBar({
  file,
  owner,
  status,
  reviewed,
  stale,
}: {
  file: string;
  owner: string;
  status: 'draft' | 'reviewed';
  reviewed?: string;
  stale?: boolean;
}) {
  const { meta } = useApp();
  const [open, setOpen] = useState(false);
  const editUrl = buildGitHubEditUrl(meta, file);

  return (
    <div className="spk-meta-disclosure spk-no-print">
      <ExpandableSection
        toggleText={strings.common.pageInfo}
        isExpanded={open}
        onToggle={(_e, expanded) => setOpen(expanded)}
        isIndented={false}
        displaySize="default"
      >
        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
          {status === 'draft' && (
            <FlexItem>
              <Label color="grey" isCompact>
                {strings.common.draft}
              </Label>
            </FlexItem>
          )}
          {stale && (
            <FlexItem>
              <Label color="yellow" isCompact>
                {strings.common.reviewDue}
              </Label>
            </FlexItem>
          )}
          <FlexItem>
            <small>
              {strings.common.owner}: {owner}
            </small>
          </FlexItem>
          {reviewed && (
            <FlexItem>
              <small>
                {strings.common.reviewed}: {reviewed}
              </small>
            </FlexItem>
          )}
          {editUrl && (
            <FlexItem>
              <Button
                variant="link"
                isInline
                component="a"
                href={editUrl}
                target="_blank"
                rel="noopener noreferrer"
                icon={<ExternalLinkAltIcon />}
                iconPosition="end"
              >
                {strings.common.editOnGitHub}
              </Button>
            </FlexItem>
          )}
        </Flex>
      </ExpandableSection>
    </div>
  );
}
