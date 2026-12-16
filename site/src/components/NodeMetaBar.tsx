import { Button, Flex, FlexItem, Label } from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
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
  const editUrl = buildGitHubEditUrl(meta, file);

  return (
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
        <span>
          {strings.common.owner}: {owner}
        </span>
      </FlexItem>
      {reviewed && (
        <FlexItem>
          <span>
            {strings.common.reviewed}: {reviewed}
          </span>
        </FlexItem>
      )}
      {editUrl && (
        <FlexItem className="spk-no-print">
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
  );
}
