import { Alert, PageSection, Title } from '@patternfly/react-core';
import { strings } from '../strings';

export function PageErrorState({ message }: { message?: string | null }) {
  return (
    <PageSection>
      <div className="spk-container">
        <Title headingLevel="h1" size="xl" style={{ marginBottom: 'var(--pf-t--global--spacer--md)' }}>
          {strings.errorTitle}
        </Title>
        <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
          {message ?? strings.notFound}
        </Alert>
      </div>
    </PageSection>
  );
}
