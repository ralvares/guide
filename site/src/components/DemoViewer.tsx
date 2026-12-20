import {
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
  List,
  ListItem,
  Stack,
  StackItem,
  Switch,
  Title,
} from '@patternfly/react-core';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { copyTextToClipboard } from '../lib/clipboard';
import { useApp } from '../lib/context';
import { computeExcludedProductSet, isLabAllowedForStack, type StackProductMeta } from '../lib/resolution';
import { strings } from '../strings';
import type { BuiltDemoPage } from '../types/generated';
import { NodeMetaBar } from './NodeMetaBar';

function CopyableCode({ code, id }: { code: string; id: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const copyGenRef = useRef(0);

  useEffect(
    () => () => {
      copyGenRef.current += 1;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const onCopy = () => {
    const gen = ++copyGenRef.current;
    void copyTextToClipboard(code).then((ok) => {
      if (!ok || gen !== copyGenRef.current) return;
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (gen === copyGenRef.current) setCopied(false);
      }, 1500);
    });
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
  hideTitle = false,
}: {
  demo: BuiltDemoPage;
  defaultRehearse?: boolean;
  showFullScreenLink?: boolean;
  hideTitle?: boolean;
}) {
  const { catalog, portfolio, filters, buildHref } = useApp();
  const [rehearse, setRehearse] = useState(defaultRehearse);
  const [stepIndex, setStepIndex] = useState(0);
  const [setupOpen, setSetupOpen] = useState(false);
  const [failsOpen, setFailsOpen] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);

  const audienceNames = new Map((catalog?.audiences ?? []).map((a) => [a.id, a.name]));
  const currentStep = demo.steps[Math.min(stepIndex, demo.steps.length - 1)];
  const demoStackProducts: StackProductMeta[] = (portfolio?.products ?? []).map((p) => ({
    id: p.id,
    short: p.short,
    name: p.name,
    tier: p.tier,
    docs: p.docs,
  }));
  const excludedProducts = computeExcludedProductSet(
    demoStackProducts,
    filters.stackMode,
    filters.excludedProducts,
  );
  const labProductsMap = new Map<string, string[]>(
    demo.lab_info?.products && demo.lab_info.products.length > 0
      ? [[demo.lab_info.key, demo.lab_info.products]]
      : [],
  );
  const showRelatedLab =
    Boolean(demo.lab_info) &&
    isLabAllowedForStack(demo.lab_info!, labProductsMap, excludedProducts, demoStackProducts);

  return (
    <Stack hasGutter>
      <StackItem>
        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }} flexWrap={{ default: 'wrap' }}>
          {!hideTitle && (
            <FlexItem>
              <Title headingLevel="h3" size="lg">
                {demo.title}
              </Title>
            </FlexItem>
          )}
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
        <div className="spk-meta-line">
          <span>
            <strong>{demo.is_demo ? strings.demo.demoLabel : strings.demo.walkthroughLabel}</strong>
          </span>
          {demo.minutes !== undefined && (
            <span className="spk-meta-dot">
              {demo.minutes} {strings.common.minutesShort}
            </span>
          )}
          {demo.audiences.length > 0 && (
            <span className="spk-meta-dot">
              {demo.audiences.map((a) => audienceNames.get(a) ?? a).join(', ')}
            </span>
          )}
        </div>
      </StackItem>

      <StackItem>
        <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }} flexWrap={{ default: 'wrap' }}>
          <FlexItem>
            <NodeMetaBar
              file={demo.file}
              status={demo.status}
              reviewed={demo.reviewed}
              stale={demo.stale}
            />
          </FlexItem>
          <FlexItem>
            <Label isCompact color={demo.rehearsed ? 'green' : 'orange'}>
              {demo.rehearsed
                ? `${strings.provenance.tier3RehearsedPrefix}: ${demo.rehearsed}`
                : strings.provenance.tier3Unrehearsed}
            </Label>
          </FlexItem>
        </Flex>
      </StackItem>

      <StackItem>
        <div className="spk-quiet-note spk-prose">
          <strong>{strings.demo.environmentNeeds}:</strong> {demo.environment.needs}
        </div>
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
                  <CopyableCode
                    key={`rehearse-step-${demo.id}-${stepIndex}`}
                    code={currentStep.do}
                    id={`rehearse-step-${demo.id}-${stepIndex}`}
                  />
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
          <ol className="pf-v6-c-list">
            {demo.steps.map((step, idx) => (
              <li key={idx}>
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
              </li>
            ))}
          </ol>
        </StackItem>
      )}

      <StackItem>
        <div className="spk-callout spk-prose">
          <strong>{strings.demo.proof}:</strong> {demo.proof}
        </div>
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

      {showRelatedLab && demo.lab_info && (
        <StackItem>
          <Content>
            <p>
              <strong>{strings.demo.relatedLab}:</strong>{' '}
              <Link to={buildHref(`/lab/${demo.lab_info.key}`)}>
                {demo.lab_info.title}
              </Link>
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
