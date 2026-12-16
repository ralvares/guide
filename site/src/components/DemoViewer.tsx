import {
  Alert,
  Button,
  Card,
  CardBody,
  ClipboardCopyButton,
  CodeBlock,
  CodeBlockAction,
  CodeBlockCode,
  Content,
  ExpandableSection,
  Flex,
  FlexItem,
  Label,
  LabelGroup,
  List,
  ListItem,
  Stack,
  StackItem,
  Switch,
  Title,
} from '@patternfly/react-core';
import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../lib/context';
import { strings } from '../strings';
import type { BuiltDemoPage } from '../types/generated';
import { NodeMetaBar } from './NodeMetaBar';

function CopyableCode({ code, id }: { code: string; id: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <CodeBlock
      actions={
        <CodeBlockAction>
          <ClipboardCopyButton
            id={id}
            textId={`${id}-code`}
            aria-label={strings.common.copy}
            onClick={onCopy}
            variant="plain"
          >
            {copied ? strings.common.copied : strings.common.copy}
          </ClipboardCopyButton>
        </CodeBlockAction>
      }
    >
      <CodeBlockCode id={`${id}-code`}>{code}</CodeBlockCode>
    </CodeBlock>
  );
}

export function DemoViewer({
  demo,
  defaultRehearse = false,
  showFullScreenLink = true,
}: {
  demo: BuiltDemoPage;
  defaultRehearse?: boolean;
  showFullScreenLink?: boolean;
}) {
  const { catalog, buildHref } = useApp();
  const [rehearse, setRehearse] = useState(defaultRehearse);
  const [stepIndex, setStepIndex] = useState(0);
  const [setupOpen, setSetupOpen] = useState(false);
  const [failsOpen, setFailsOpen] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);

  const audienceNames = new Map((catalog?.audiences ?? []).map((a) => [a.id, a.name]));
  const currentStep = demo.steps[Math.min(stepIndex, demo.steps.length - 1)];

  return (
    <Stack hasGutter>
      <StackItem>
        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
          <FlexItem>
            <Title headingLevel="h3" size="lg">
              {demo.title}
            </Title>
          </FlexItem>
          <FlexItem className="spk-no-print">
            <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsMd' }}>
              <FlexItem>
                <Switch
                  id={`rehearse-${demo.id}`}
                  label={strings.demo.rehearseMode}
                  isChecked={rehearse}
                  onChange={(_e, checked) => {
                    setRehearse(checked);
                    setStepIndex(0);
                  }}
                />
              </FlexItem>
              {showFullScreenLink && (
                <FlexItem>
                  <Button
                    variant="link"
                    isInline
                    component={(props) => <Link {...props} to={buildHref(`/demo/${demo.id}`)} />}
                  >
                    {strings.demo.openFullScreen}
                  </Button>
                </FlexItem>
              )}
            </Flex>
          </FlexItem>
        </Flex>
      </StackItem>

      <StackItem>
        <LabelGroup>
          <Label color={demo.is_demo ? 'blue' : 'teal'}>
            {demo.is_demo ? strings.demo.demoLabel : strings.demo.walkthroughLabel}
          </Label>
          {demo.minutes !== undefined && (
            <Label color="grey">
              {demo.minutes} {strings.common.minutesShort}
            </Label>
          )}
          {demo.audiences.map((a) => (
            <Label key={a} variant="outline">
              {audienceNames.get(a) ?? a}
            </Label>
          ))}
        </LabelGroup>
      </StackItem>

      <StackItem>
        <NodeMetaBar
          file={demo.file}
          owner={demo.owner}
          status={demo.status}
          reviewed={demo.reviewed}
          stale={demo.stale}
        />
      </StackItem>

      <StackItem>
        <Alert isInline variant="info" title={strings.demo.environmentNeeds}>
          {demo.environment.needs}
        </Alert>
      </StackItem>

      {demo.setup && demo.setup.length > 0 && (
        <StackItem>
          <ExpandableSection
            toggleText={strings.demo.setup}
            isExpanded={setupOpen}
            onToggle={(_e, open) => setSetupOpen(open)}
          >
            <CopyableCode code={demo.setup.join('\n')} id={`setup-${demo.id}`} />
          </ExpandableSection>
        </StackItem>
      )}

      {rehearse && currentStep ? (
        <StackItem>
          <Card>
            <CardBody>
              <Stack hasGutter>
                <StackItem>
                  <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
                    <FlexItem>
                      <Label color="blue">
                        {strings.demo.stepOf} {stepIndex + 1} {strings.demo.of} {demo.steps.length}
                      </Label>
                    </FlexItem>
                    <FlexItem>
                      <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                        <FlexItem>
                          <Button
                            variant="secondary"
                            isDisabled={stepIndex === 0}
                            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                          >
                            {strings.common.previous}
                          </Button>
                        </FlexItem>
                        <FlexItem>
                          <Button
                            variant="primary"
                            isDisabled={stepIndex >= demo.steps.length - 1}
                            onClick={() => setStepIndex((i) => Math.min(demo.steps.length - 1, i + 1))}
                          >
                            {strings.common.next}
                          </Button>
                        </FlexItem>
                      </Flex>
                    </FlexItem>
                  </Flex>
                </StackItem>
                <StackItem>
                  <p className="spk-rehearse-say">{currentStep.say}</p>
                </StackItem>
                <StackItem>
                  <CopyableCode code={currentStep.do} id={`rehearse-step-${demo.id}-${stepIndex}`} />
                </StackItem>
                <StackItem>
                  <Content>
                    <p>
                      <strong>{strings.demo.pointAt}:</strong> {currentStep.show}
                    </p>
                    <p>
                      <strong>{strings.demo.expect}:</strong> {currentStep.expect}
                    </p>
                  </Content>
                </StackItem>
              </Stack>
            </CardBody>
          </Card>
        </StackItem>
      ) : (
        <StackItem>
          <List component="ol">
            {demo.steps.map((step, idx) => (
              <ListItem key={idx}>
                <Stack hasGutter>
                  <StackItem>
                    <em>{step.say}</em>
                  </StackItem>
                  <StackItem>
                    <CopyableCode code={step.do} id={`step-${demo.id}-${idx}`} />
                  </StackItem>
                  <StackItem>
                    <Content>
                      <p>
                        <strong>{strings.demo.pointAt}:</strong> {step.show}
                      </p>
                      <p>
                        <strong>{strings.demo.expect}:</strong> {step.expect}
                      </p>
                    </Content>
                  </StackItem>
                </Stack>
              </ListItem>
            ))}
          </List>
        </StackItem>
      )}

      <StackItem>
        <Alert isInline variant="success" title={strings.demo.proof}>
          {demo.proof}
        </Alert>
      </StackItem>

      {demo.evidence && (
        <StackItem>
          <Content>
            <p>
              <strong>{strings.demo.evidence}:</strong> {demo.evidence}
            </p>
          </Content>
        </StackItem>
      )}

      {demo.lab_info && (
        <StackItem>
          <Content>
            <p>
              <strong>{strings.demo.relatedLab}:</strong>{' '}
              <a href={demo.lab_info.url} target="_blank" rel="noopener noreferrer">
                {demo.lab_info.title}
              </a>
            </p>
          </Content>
        </StackItem>
      )}

      {demo.if_it_fails && demo.if_it_fails.length > 0 && (
        <StackItem>
          <ExpandableSection
            toggleText={strings.demo.ifItFails}
            isExpanded={failsOpen}
            onToggle={(_e, open) => setFailsOpen(open)}
          >
            <List>
              {demo.if_it_fails.map((line, idx) => (
                <ListItem key={idx}>{line}</ListItem>
              ))}
            </List>
          </ExpandableSection>
        </StackItem>
      )}

      {demo.cleanup && demo.cleanup.length > 0 && (
        <StackItem>
          <ExpandableSection
            toggleText={strings.demo.cleanup}
            isExpanded={cleanupOpen}
            onToggle={(_e, open) => setCleanupOpen(open)}
          >
            <CopyableCode code={demo.cleanup.join('\n')} id={`cleanup-${demo.id}`} />
          </ExpandableSection>
        </StackItem>
      )}
    </Stack>
  );
}
