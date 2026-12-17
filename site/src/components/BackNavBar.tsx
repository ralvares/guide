import { Breadcrumb, BreadcrumbItem, Button, Flex, FlexItem } from '@patternfly/react-core';
import { ArrowLeftIcon } from '@patternfly/react-icons';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';

export function BackNavBar({
  parentPath,
  parentLabel,
  currentLabel,
}: {
  parentPath: string;
  parentLabel: string;
  currentLabel: string;
}) {
  const navigate = useNavigate();
  const { buildHref } = useApp();

  return (
    <Flex
      alignItems={{ default: 'alignItemsCenter' }}
      spaceItems={{ default: 'spaceItemsMd' }}
      flexWrap={{ default: 'wrap' }}
      className="spk-no-print"
    >
      <FlexItem>
        <Button
          variant="secondary"
          size="sm"
          icon={<ArrowLeftIcon />}
          onClick={() => {
            const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
            if (idx > 0) navigate(-1);
            else navigate(buildHref(parentPath));
          }}
        >
          {strings.common.back}
        </Button>
      </FlexItem>
      <FlexItem style={{ minWidth: 0, maxWidth: '100%' }}>
        <Breadcrumb>
          <BreadcrumbItem>
            <Link to={buildHref(parentPath)}>{parentLabel}</Link>
          </BreadcrumbItem>
          <BreadcrumbItem isActive>{currentLabel}</BreadcrumbItem>
        </Breadcrumb>
      </FlexItem>
    </Flex>
  );
}
